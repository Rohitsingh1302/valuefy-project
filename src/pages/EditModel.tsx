import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getModelFunds, saveModelFunds } from "@/lib/data";
import type { ModelFund } from "@/lib/types";
import { toast } from "sonner";

export default function EditModel() {
  const queryClient = useQueryClient();
  const { data: serverFunds = [], isLoading } = useQuery({
    queryKey: ["model-funds"],
    queryFn: getModelFunds,
  });

  const [funds, setFunds] = useState<ModelFund[]>([]);
  const [initialized, setInitialized] = useState(false);

  // Sync local state once server data arrives
  if (!initialized && serverFunds.length > 0) {
    setFunds(serverFunds);
    setInitialized(true);
  }

  const totalAllocation = useMemo(() => funds.reduce((s, f) => s + f.allocation_pct, 0), [funds]);
  const isValid = Math.abs(totalAllocation - 100) < 0.01;

  const handleChange = (fund_id: string, value: number) => {
    setFunds((prev) => prev.map((f) => (f.fund_id === fund_id ? { ...f, allocation_pct: value } : f)));
  };

  const handleSave = async () => {
    if (!isValid) return;
    try {
      await saveModelFunds(funds);
      queryClient.invalidateQueries({ queryKey: ["model-funds"] });
      toast.success("Model portfolio updated. Dashboard will reflect new allocations.");
    } catch (e: any) {
      toast.error(e.message || "Failed to save model funds.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm animate-pulse">Loading model funds...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <header className="border-b px-8 py-5">
        <p className="label-xs">Edit Model Portfolio</p>
        <h1 className="mt-1 text-lg font-bold text-foreground">
          Wealth Builder 2025 — Target Allocation
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Adjust target percentages. They must total exactly 100%.
        </p>
      </header>

      <div className="p-8 space-y-6 max-w-2xl">
        {/* Allocation counter */}
        <div className="card-surface p-5 flex items-center justify-between">
          <div>
            <p className="label-xs">Total Allocation</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${isValid ? "text-buy" : "text-sell"}`}>
              {totalAllocation.toFixed(1)}%
            </p>
          </div>
          <div className="text-right">
            <p className="label-xs">Remaining</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${isValid ? "text-buy" : "text-sell"}`}>
              {(100 - totalAllocation).toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Fund editors */}
        <div className="card-surface overflow-hidden">
          <div className="border-b px-5 py-3">
            <p className="text-sm font-semibold text-foreground">Recommended Funds</p>
          </div>
          <div className="divide-y">
            {funds.map((fund) => (
              <div key={fund.fund_id} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{fund.fund_name}</p>
                  <p className="text-[11px] text-muted-foreground">{fund.asset_class} · {fund.fund_id}</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range" min={0} max={100} step={0.5}
                    value={fund.allocation_pct}
                    onChange={(e) => handleChange(fund.fund_id, parseFloat(e.target.value))}
                    className="w-32 accent-primary"
                  />
                  <div className="relative">
                    <input
                      type="number" min={0} max={100} step={0.5}
                      value={fund.allocation_pct}
                      onChange={(e) => handleChange(fund.fund_id, parseFloat(e.target.value) || 0)}
                      className="w-20 rounded-md border bg-background px-3 py-1.5 text-right text-[13px] font-semibold tabular-nums text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground pointer-events-none">%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Allocation bar */}
        <div className="h-2 w-full rounded-full bg-secondary overflow-hidden flex">
          {funds.map((fund, i) => {
            const colors = ["bg-primary", "bg-buy", "bg-review", "bg-sell", "bg-muted-foreground"];
            return (
              <div
                key={fund.fund_id}
                className={`h-full ${colors[i % colors.length]} transition-all`}
                style={{ width: `${fund.allocation_pct}%` }}
              />
            );
          })}
        </div>

        <button
          onClick={handleSave}
          disabled={!isValid}
          className={`press-effect rounded-md px-6 py-2.5 text-[13px] font-semibold transition-all ${
            isValid
              ? "bg-primary text-primary-foreground hover:opacity-90"
              : "bg-primary/20 text-primary/40 cursor-not-allowed"
          }`}
        >
          Update Model & Recalculate
        </button>
      </div>
    </div>
  );
}
