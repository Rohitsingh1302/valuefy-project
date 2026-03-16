import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// SQLite DB file stored at project root
const DB_PATH = path.resolve(__dirname, "../rebalance.db");
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma("journal_mode = WAL");

// ── Create Tables ──────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS model_funds (
    fund_id       TEXT PRIMARY KEY,
    fund_name     TEXT NOT NULL,
    asset_class   TEXT NOT NULL CHECK(asset_class IN ('EQUITY','DEBT','GOLD')),
    allocation_pct REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS client_holdings (
    holding_id    INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id     TEXT NOT NULL,
    fund_id       TEXT NOT NULL,
    fund_name     TEXT NOT NULL,
    current_value REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS rebalance_sessions (
    session_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id       TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    portfolio_value REAL NOT NULL,
    total_to_buy    REAL NOT NULL,
    total_to_sell   REAL NOT NULL,
    net_cash_needed REAL NOT NULL,
    status          TEXT NOT NULL DEFAULT 'PENDING'
      CHECK(status IN ('PENDING','APPLIED','DISMISSED'))
  );

  CREATE TABLE IF NOT EXISTS rebalance_items (
    item_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id         INTEGER NOT NULL REFERENCES rebalance_sessions(session_id),
    fund_id            TEXT NOT NULL,
    fund_name          TEXT NOT NULL,
    action             TEXT NOT NULL CHECK(action IN ('BUY','SELL','REVIEW')),
    amount             REAL NOT NULL,
    current_pct        REAL NOT NULL,
    target_pct         REAL,
    post_rebalance_pct REAL NOT NULL DEFAULT 0,
    is_model_fund      INTEGER NOT NULL DEFAULT 1
  );
`);

// ── Seed default data only if tables are empty ─────────────────

const fundCount = (db.prepare("SELECT COUNT(*) as c FROM model_funds").get() as { c: number }).c;

if (fundCount === 0) {
  const insertFund = db.prepare(
    "INSERT INTO model_funds (fund_id, fund_name, asset_class, allocation_pct) VALUES (?, ?, ?, ?)"
  );
  const seedFunds = db.transaction(() => {
    insertFund.run("F001", "Mirae Asset Large Cap Fund",       "EQUITY", 30);
    insertFund.run("F002", "Parag Parikh Flexi Cap Fund",      "EQUITY", 25);
    insertFund.run("F003", "HDFC Mid Cap Opportunities Fund",  "EQUITY", 20);
    insertFund.run("F004", "ICICI Prudential Bond Fund",       "DEBT",   15);
    insertFund.run("F005", "Nippon India Gold ETF",            "GOLD",   10);
  });
  seedFunds();
}

const holdingCount = (db.prepare("SELECT COUNT(*) as c FROM client_holdings").get() as { c: number }).c;

if (holdingCount === 0) {
  const insertHolding = db.prepare(
    "INSERT INTO client_holdings (client_id, fund_id, fund_name, current_value) VALUES (?, ?, ?, ?)"
  );
  const seedHoldings = db.transaction(() => {
    insertHolding.run("C001", "F001", "Mirae Asset Large Cap Fund",      90000);
    insertHolding.run("C001", "F002", "Parag Parikh Flexi Cap Fund",     155000);
    insertHolding.run("C001", "F003", "HDFC Mid Cap Opportunities Fund", 0);
    insertHolding.run("C001", "F004", "ICICI Prudential Bond Fund",      110000);
    insertHolding.run("C001", "F005", "Nippon India Gold ETF",           145000);
    insertHolding.run("C001", "F006", "Axis Bluechip Fund",              80000);
  });
  seedHoldings();
}

export default db;
