export interface ModelFund {
  fund_id: string;
  fund_name: string;
  asset_class: "EQUITY" | "DEBT" | "GOLD";
  allocation_pct: number;
}

export interface ClientHolding {
  holding_id: number;
  client_id: string;
  fund_id: string;
  fund_name: string;
  current_value: number;
}

export interface Client {
  client_id: string;
  client_name: string;
  total_invested: number;
}

export interface RebalanceSession {
  session_id: number;
  client_id: string;
  created_at: string;
  portfolio_value: number;
  total_to_buy: number;
  total_to_sell: number;
  net_cash_needed: number;
  status: "PENDING" | "APPLIED" | "DISMISSED";
}

export interface RebalanceItem {
  item_id: number;
  session_id: number;
  fund_id: string;
  fund_name: string;
  action: "BUY" | "SELL" | "REVIEW";
  amount: number;
  current_pct: number;
  target_pct: number | null;
  post_rebalance_pct: number;
  is_model_fund: 0 | 1;
}

export interface RebalanceResult {
  fund_id: string;
  fund_name: string;
  asset_class?: string;
  target_pct: number;
  current_pct: number;
  drift: number;
  action: "BUY" | "SELL" | "REVIEW";
  amount: number;
  is_model_fund: boolean;
}
