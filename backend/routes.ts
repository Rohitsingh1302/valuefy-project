import { Router, Request, Response } from "express";
import db from "./db";

const router = Router();

// ── GET /api/model-funds ───────────────────────────────────────
router.get("/model-funds", (_req: Request, res: Response) => {
  const funds = db.prepare("SELECT * FROM model_funds").all();
  res.json(funds);
});

// ── PUT /api/model-funds ───────────────────────────────────────
// Body: [{ fund_id, fund_name, asset_class, allocation_pct }]
router.put("/model-funds", (req: Request, res: Response) => {
  const funds = req.body as { fund_id: string; fund_name: string; asset_class: string; allocation_pct: number }[];

  const total = funds.reduce((s, f) => s + f.allocation_pct, 0);
  if (Math.abs(total - 100) > 0.01) {
    res.status(400).json({ error: "Total allocation must equal 100%" });
    return;
  }

  const update = db.prepare(
    "UPDATE model_funds SET allocation_pct = ? WHERE fund_id = ?"
  );
  const updateAll = db.transaction(() => {
    for (const f of funds) update.run(f.allocation_pct, f.fund_id);
  });
  updateAll();

  res.json({ success: true });
});

// ── GET /api/holdings ──────────────────────────────────────────
router.get("/holdings", (_req: Request, res: Response) => {
  const holdings = db
    .prepare("SELECT * FROM client_holdings WHERE client_id = 'C001'")
    .all();
  res.json(holdings);
});

// ── PATCH /api/holdings/:id ───────────────────────────────────
router.patch("/holdings/:id", (req: Request, res: Response) => {
  const { current_value } = req.body as { current_value: number };
  db.prepare("UPDATE client_holdings SET current_value = ? WHERE holding_id = ?").run(current_value, req.params.id);
  res.json({ success: true });
});

// ── PATCH /api/sessions/:id/status ────────────────────────────
router.patch("/sessions/:id/status", (req: Request, res: Response) => {
  const { status } = req.body as { status: string };
  if (!["PENDING", "APPLIED", "DISMISSED"].includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  db.prepare("UPDATE rebalance_sessions SET status = ? WHERE session_id = ?").run(status, req.params.id);
  res.json({ success: true });
});

// ── GET /api/clients ───────────────────────────────────────────
router.get("/clients", (_req: Request, res: Response) => {
  const clients = db.prepare("SELECT DISTINCT client_id FROM client_holdings").all() as { client_id: string }[];
  res.json(clients.map((c) => c.client_id));
});

// ── GET /api/sessions ──────────────────────────────────────────
router.get("/sessions", (_req: Request, res: Response) => {
  const sessions = db
    .prepare("SELECT * FROM rebalance_sessions ORDER BY created_at DESC")
    .all();
  res.json(sessions);
});

// ── GET /api/sessions/:id/items ────────────────────────────────
router.get("/sessions/:id/items", (req: Request, res: Response) => {
  const items = db
    .prepare("SELECT * FROM rebalance_items WHERE session_id = ?")
    .all(req.params.id);
  res.json(items);
});

// ── POST /api/sessions ─────────────────────────────────────────
// Body: { session: RebalanceSession, items: RebalanceItem[] }
router.post("/sessions", (req: Request, res: Response) => {
  const { session, items } = req.body;

  const insertSession = db.prepare(`
    INSERT INTO rebalance_sessions
      (client_id, created_at, portfolio_value, total_to_buy, total_to_sell, net_cash_needed, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO rebalance_items
      (session_id, fund_id, fund_name, action, amount, current_pct, target_pct, post_rebalance_pct, is_model_fund)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const saveAll = db.transaction(() => {
    const result = insertSession.run(
      session.client_id,
      session.created_at,
      session.portfolio_value,
      session.total_to_buy,
      session.total_to_sell,
      session.net_cash_needed,
      session.status
    );
    const sessionId = result.lastInsertRowid;

    for (const item of items) {
      insertItem.run(
        sessionId,
        item.fund_id,
        item.fund_name,
        item.action,
        item.amount,
        item.current_pct,
        item.target_pct ?? null,
        item.post_rebalance_pct,
        item.is_model_fund
      );
    }
    return sessionId;
  });

  const sessionId = saveAll();
  res.json({ success: true, session_id: sessionId });
});

export default router;
