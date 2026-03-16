import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, AlertTriangle, Save } from "lucide-react";
import { getModelFunds, getClientHoldings, saveRebalanceSession, CLIENT } from "@/lib/data";
import { calculateRebalance, formatRupee, formatPct } from "@/lib/rebalance";
import ActionBadge from "@/components/ActionBadge";
import StatCard from "@/components/StatCard";
import { toast } from "sonner";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

export default function Dashboard() {
  const queryClient = useQueryClient();

  const { data: holdings = [], isLoading: loadingH } = useQuery({
    queryKey: ["holdings"],
    queryFn: getClientHoldings,
  });

  const { data: modelFunds = [], isLoading: loadingM } = useQuery({
    queryKey: ["model-funds"],
    queryFn: getModelFunds,
  });

  const isLoading = loadingH || loadingM;

  const results = calculateRebalance(holdings, modelFunds);
  const totalValue = holdings.reduce((s, h) => s + h.current_value, 0);

  const totalBuy  = results.filter((r) => r.action === "BUY").reduce((s, r) => s + r.amount, 0);
  const totalSell = results.filter((r) => r.action === "SELL").reduce((s, r) => s + r.amount, 0);
  const freshCapital = totalBuy - totalSell;
  const driftCount = results.filter((r) => r.is_model_fund && Math.abs(r.drift) > 0.5).length;

  const handleSaveRebalancing = useCallback(async () => {
    try {
      const session = {
        client_id: CLIENT.client_id,
        created_at: new Date().toISOString(),
        portfolio_value: totalValue,
        total_to_buy: totalBuy,
        total_to_sell: totalSell,
        net_cash_needed: freshCapital,
        status: "PENDING" as const,
      };

      const items = results.map((r) => ({
        fund_id: r.fund_id,
        fund_name: r.fund_name,
        action: r.action,
        amount: r.amount,
        current_pct: r.current_pct,
        target_pct: r.is_model_fund ? r.target_pct : null,
        post_rebalance_pct: r.is_model_fund ? r.target_pct : 0,
        is_model_fund: r.is_model_fund ? 1 : 0,
      }));

      await saveRebalanceSession(session, items);
      toast.success("Rebalancing recommendation saved to history.");
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    } catch {
      toast.error("Failed to save. Is the backend running?");
    }
  }, [results, totalValue, totalBuy, totalSell, freshCapital, queryClient]);

  const handleRecalculate = () => {
    queryClient.invalidateQueries({ queryKey: ["holdings"] });
    queryClient.invalidateQueries({ queryKey: ["model-funds"] });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm animate-pulse">Loading portfolio data...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <header className="border-b px-8 py-5">
        <p className="label-xs">Wealth Builder 2025</p>
        <h1 className="mt-1 text-lg font-bold text-foreground">
          Portfolio Health: {CLIENT.client_name}
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Drift detected in {driftCount} funds. System recommends adding{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {formatRupee(freshCapital)}
          </span>{" "}
          to reach target allocation.
        </p>
      </header>

      <div className="p-8 space-y-6">
        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Portfolio"     value={formatRupee(totalValue)} />
          <StatCard label="Total to Buy"        value={formatRupee(totalBuy)}   variant="buy"  icon={<TrendingUp className="h-4 w-4" />} />
          <StatCard label="Total to Sell"       value={formatRupee(totalSell)}  variant="sell" icon={<TrendingDown className="h-4 w-4" />} />
          <StatCard label="Fresh Capital Needed" value={formatRupee(freshCapital)} icon={<AlertTriangle className="h-4 w-4" />} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card-surface p-5">
            <p className="text-sm font-semibold text-foreground mb-4">Allocation: Plan vs Today</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={results.filter(r => r.is_model_fund).map(r => ({ name: r.fund_name.split(" ").slice(0,2).join(" "), plan: r.target_pct, today: parseFloat(r.current_pct.toFixed(1)) }))} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} unit="%" />
                <Tooltip formatter={(v: number) => v.toFixed(1) + "%"} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="plan" name="Plan %" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                <Bar dataKey="today" name="Today %" fill="hsl(var(--muted-foreground))" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card-surface p-5">
            <p className="text-sm font-semibold text-foreground mb-4">Current Portfolio Breakdown</p>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={results.map(r => ({ name: r.fund_name.split(" ").slice(0,2).join(" "), value: parseFloat(r.current_pct.toFixed(1)) })).filter(r => r.value > 0)} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name} ${value}%`} labelLine={false}>
                  {results.map((_, idx) => (
                    <Cell key={idx} fill={["hsl(var(--primary))","#6366f1","#f59e0b","#10b981","#ef4444","#8b5cf6"][idx % 6]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => v.toFixed(1) + "%"} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="card-surface overflow-hidden">
          <div className="border-b px-5 py-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Rebalancing Recommendations</p>
            <div className="flex gap-2">
              <button
                onClick={handleRecalculate}
                className="press-effect rounded-md border px-3 py-1.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                Recalculate
              </button>
              <button
                onClick={handleSaveRebalancing}
                className="press-effect flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                <Save className="h-3.5 w-3.5" />
                Save Rebalancing
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-secondary/50">
                  <th className="label-xs px-5 py-3 text-left">Fund Name</th>
                  <th className="label-xs px-5 py-3 text-right">Plan %</th>
                  <th className="label-xs px-5 py-3 text-right">Today %</th>
                  <th className="label-xs px-5 py-3 text-right">Drift</th>
                  <th className="label-xs px-5 py-3 text-center">Action</th>
                  <th className="label-xs px-5 py-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {results.map((row, i) => (
                    <motion.tr
                      key={row.fund_id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className={`border-b transition-colors hover:bg-secondary/30 ${
                        row.action === "REVIEW" ? "bg-review-bg/30" : ""
                      }`}
                    >
                      <td className="text-table px-5 py-3 font-medium text-foreground">
                        {row.fund_name}
                        {row.action === "REVIEW" && (
                          <span className="ml-2 text-[10px] text-review-foreground font-semibold">
                            Not in plan
                          </span>
                        )}
                      </td>
                      <td className="text-table tabular-nums px-5 py-3 text-right text-muted-foreground">
                        {row.is_model_fund ? formatPct(row.target_pct) : "—"}
                      </td>
                      <td className="text-table tabular-nums px-5 py-3 text-right font-semibold text-foreground">
                        {formatPct(row.current_pct)}
                      </td>
                      <td className={`text-table tabular-nums px-5 py-3 text-right font-semibold ${
                        row.action === "REVIEW"
                          ? "text-muted-foreground"
                          : row.drift > 0 ? "text-buy"
                          : row.drift < 0 ? "text-sell"
                          : "text-foreground"
                      }`}>
                        {row.action === "REVIEW"
                          ? "—"
                          : `${row.drift >= 0 ? "+" : ""}${formatPct(row.drift)}`}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <ActionBadge type={row.action} />
                      </td>
                      <td className="text-table tabular-nums px-5 py-3 text-right font-semibold text-foreground">
                        {formatRupee(row.amount)}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
