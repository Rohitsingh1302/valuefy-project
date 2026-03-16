import type { ModelFund, ClientHolding, RebalanceResult } from "./types";

/**
 * Core Rebalancing Calculation Engine
 * 
 * Compares client's current holdings against the model portfolio
 * and calculates the drift and required actions (BUY/SELL/REVIEW).
 * 
 * Steps:
 * 1. Compute total portfolio value from ALL holdings (including non-model funds)
 * 2. For each holding, compute current % = (current_value / total) * 100
 * 3. Compare with target % from model_funds
 * 4. Drift = target% - current%
 * 5. If drift > 0 → BUY, drift < 0 → SELL
 * 6. If fund is NOT in model → flag as REVIEW (do NOT buy or sell)
 * 7. Amount = |drift / 100| * totalValue
 * 
 * Edge cases handled:
 * - Fund in model but client holds ₹0 (e.g., HDFC Mid Cap) → BUY full target amount
 * - Fund held by client but NOT in model (e.g., Axis Bluechip) → REVIEW
 * - REVIEW funds are excluded from BUY/SELL totals
 */
export function calculateRebalance(
  holdings: ClientHolding[],
  modelFunds: ModelFund[]
): RebalanceResult[] {
  // Step 1: Total portfolio value from ALL holdings
  const totalValue = holdings.reduce((sum, h) => sum + h.current_value, 0);
  if (totalValue === 0) return [];

  const results: RebalanceResult[] = [];

  // Step 2-6: Process each holding
  for (const holding of holdings) {
    const model = modelFunds.find((m) => m.fund_id === holding.fund_id);
    const currentPct = (holding.current_value / totalValue) * 100;

    if (!model) {
      // Fund NOT in model → REVIEW (do not buy or sell)
      results.push({
        fund_id: holding.fund_id,
        fund_name: holding.fund_name,
        target_pct: 0,
        current_pct: currentPct,
        drift: 0, // No drift for non-model funds
        action: "REVIEW",
        amount: holding.current_value,
        is_model_fund: false,
      });
    } else {
      const drift = model.allocation_pct - currentPct;
      const amount = Math.abs(drift / 100) * totalValue;
      results.push({
        fund_id: holding.fund_id,
        fund_name: holding.fund_name,
        asset_class: model.asset_class,
        target_pct: model.allocation_pct,
        current_pct: currentPct,
        drift,
        action: drift >= 0 ? "BUY" : "SELL",
        amount: Math.round(amount), // Round to whole rupees
        is_model_fund: true,
      });
    }
  }

  // Check for model funds not held by client at all
  for (const model of modelFunds) {
    const held = holdings.find((h) => h.fund_id === model.fund_id);
    if (!held) {
      const amount = (model.allocation_pct / 100) * totalValue;
      results.push({
        fund_id: model.fund_id,
        fund_name: model.fund_name,
        asset_class: model.asset_class,
        target_pct: model.allocation_pct,
        current_pct: 0,
        drift: model.allocation_pct,
        action: "BUY",
        amount: Math.round(amount),
        is_model_fund: true,
      });
    }
  }

  return results;
}

/** Format number as Indian Rupee with commas (Indian numbering system) */
export function formatRupee(value: number): string {
  return "₹" + value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Format percentage to 1 decimal */
export function formatPct(value: number): string {
  return value.toFixed(1) + "%";
}
