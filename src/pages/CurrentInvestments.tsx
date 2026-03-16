import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getClientHoldings, getModelFunds, updateHolding, CLIENT } from "@/lib/data";
import { formatRupee } from "@/lib/rebalance";
import StatCard from "@/components/StatCard";
import { Wallet, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";

export default function CurrentInvestments() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

  const { data: holdings = [], isLoading: loadingH } = useQuery({
    queryKey: ["holdings"],
    queryFn: getClientHoldings,
  });

  const { data: modelFunds = [], isLoading: loadingM } = useQuery({
    queryKey: ["model-funds"],
    queryFn: getModelFunds,
  });

  const totalValue = holdings.reduce((s, h) => s + h.current_value, 0);

  async function handleSave(holdingId: number) {
    const val = parseFloat(editValue);
    if (isNaN(val) || val < 0) { toast.error("Enter a valid amount."); return; }
    try {
      await updateHolding(holdingId, val);
      queryClient.invalidateQueries({ queryKey: ["holdings"] });
      toast.success("Holding updated.");
      setEditingId(null);
    } catch {
      toast.error("Failed to update holding.");
    }
  }

  if (loadingH || loadingM) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm animate-pulse">Loading holdings...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <header className="border-b px-8 py-5">
        <p className="label-xs">Current Investments</p>
        <h1 className="mt-1 text-lg font-bold text-foreground">
          {CLIENT.client_name}'s Holdings
        </h1>
      </header>

      <div className="p-8 space-y-6">
        <div className="max-w-xs">
          <StatCard
            label="Total Portfolio Value"
            value={formatRupee(totalValue)}
            icon={<Wallet className="h-4 w-4" />}
          />
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b px-5 py-3">
            <p className="text-sm font-semibold text-foreground">All Funds</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b bg-secondary/50">
                <th className="label-xs px-5 py-3 text-left">Fund ID</th>
                <th className="label-xs px-5 py-3 text-left">Fund Name</th>
                <th className="label-xs px-5 py-3 text-right">Current Value (₹)</th>
                <th className="label-xs px-5 py-3 text-right">% of Portfolio</th>
                <th className="label-xs px-5 py-3 text-center">In Plan?</th>
                <th className="label-xs px-5 py-3 text-center">Edit</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => {
                const inPlan = modelFunds.some((m) => m.fund_id === h.fund_id);
                const isEditing = editingId === h.holding_id;
                return (
                  <tr
                    key={h.holding_id}
                    className={`border-b transition-colors hover:bg-secondary/30 ${!inPlan ? "bg-review-bg/30" : ""}`}
                  >
                    <td className="text-table px-5 py-3 text-muted-foreground font-mono text-[12px]">{h.fund_id}</td>
                    <td className="text-table px-5 py-3 font-medium text-foreground">{h.fund_name}</td>
                    <td className="text-table tabular-nums px-5 py-3 text-right font-semibold text-foreground">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-32 rounded border px-2 py-1 text-right text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                          autoFocus
                          onKeyDown={(e) => { if (e.key === "Enter") handleSave(h.holding_id); if (e.key === "Escape") setEditingId(null); }}
                        />
                      ) : (
                        formatRupee(h.current_value)
                      )}
                    </td>
                    <td className="text-table tabular-nums px-5 py-3 text-right text-muted-foreground">
                      {totalValue > 0 ? ((h.current_value / totalValue) * 100).toFixed(1) + "%" : "0.0%"}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        inPlan
                          ? "bg-buy-bg text-buy-foreground border-buy/20"
                          : "bg-review-bg text-review-foreground border-review/20"
                      }`}>
                        {inPlan ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleSave(h.holding_id)} className="press-effect rounded p-1 hover:bg-buy-bg text-buy-foreground"><Check className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setEditingId(null)} className="press-effect rounded p-1 hover:bg-sell-bg text-sell-foreground"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditingId(h.holding_id); setEditValue(String(h.current_value)); }}
                          className="press-effect rounded p-1 text-muted-foreground hover:text-foreground hover:bg-secondary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-secondary/50">
                <td className="px-5 py-3" />
                <td className="text-table px-5 py-3 font-bold text-foreground">Total</td>
                <td className="text-table tabular-nums px-5 py-3 text-right font-bold text-foreground">{formatRupee(totalValue)}</td>
                <td className="text-table tabular-nums px-5 py-3 text-right font-bold text-foreground">100.0%</td>
                <td /><td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
