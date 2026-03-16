import type { ModelFund, ClientHolding, Client, RebalanceSession, RebalanceItem } from "./types";

const API = "http://localhost:3001/api";

export const CLIENT: Client = {
  client_id: "C001",
  client_name: "Amit Sharma",
  total_invested: 500000,
};

// ── Model Funds ────────────────────────────────────────────────

export async function getModelFunds(): Promise<ModelFund[]> {
  const res = await fetch(`${API}/model-funds`);
  if (!res.ok) throw new Error("Failed to fetch model funds");
  return res.json();
}

export async function saveModelFunds(funds: ModelFund[]): Promise<void> {
  const res = await fetch(`${API}/model-funds`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(funds),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to save model funds");
  }
}

// ── Client Holdings ────────────────────────────────────────────

export async function getClientHoldings(): Promise<ClientHolding[]> {
  const res = await fetch(`${API}/holdings`);
  if (!res.ok) throw new Error("Failed to fetch holdings");
  return res.json();
}

export async function updateHolding(holdingId: number, currentValue: number): Promise<void> {
  const res = await fetch(`${API}/holdings/${holdingId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ current_value: currentValue }),
  });
  if (!res.ok) throw new Error("Failed to update holding");
}

export async function updateSessionStatus(sessionId: number, status: "APPLIED" | "DISMISSED"): Promise<void> {
  const res = await fetch(`${API}/sessions/${sessionId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update session status");
}

// ── Rebalance Sessions ─────────────────────────────────────────

export async function getRebalanceSessions(): Promise<RebalanceSession[]> {
  const res = await fetch(`${API}/sessions`);
  if (!res.ok) throw new Error("Failed to fetch sessions");
  return res.json();
}

export async function getRebalanceItems(sessionId: number): Promise<RebalanceItem[]> {
  const res = await fetch(`${API}/sessions/${sessionId}/items`);
  if (!res.ok) throw new Error("Failed to fetch session items");
  return res.json();
}

export async function saveRebalanceSession(
  session: Omit<RebalanceSession, "session_id">,
  items: Omit<RebalanceItem, "item_id" | "session_id">[]
): Promise<void> {
  const res = await fetch(`${API}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session, items }),
  });
  if (!res.ok) throw new Error("Failed to save rebalance session");
}
