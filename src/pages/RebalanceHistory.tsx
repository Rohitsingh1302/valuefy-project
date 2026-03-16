import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRebalanceSessions, getRebalanceItems, updateSessionStatus } from "@/lib/data";
import { formatRupee } from "@/lib/rebalance";
import ActionBadge from "@/components/ActionBadge";
import type { RebalanceItem } from "@/lib/types";
import { toast } from "sonner";
import { Download } from "lucide-react";

async function getAllSessionsWithItems() {
  const sessions = await getRebalanceSessions();
  const itemsPerSession = await Promise.all(
    sessions.map((s) => getRebalanceItems(s.session_id))
  );
  return sessions.map((s, i) => ({ ...s, items: itemsPerSession[i] as RebalanceItem[] }));
}

function exportCSV(session: ReturnType<typeof getAllSessionsWithItems> extends Promise<infer T> ? T[number] : never) {
  const rows = [
    ["Session ID", session.session_id],
    ["Date", new Date(session.created_at).toLocaleString("en-IN")],
    ["Portfolio Value", session.portfolio_value],
    ["Net Cash Needed", session.net_cash_needed],
    ["Status", session.status],
    [],
    ["Fund", "Action", "Amount (₹)"],
    ...session.items.map((it) => [it.fund_name, it.action, it.amount]),
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rebalance-session-${session.session_id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RebalanceHistory() {
  const queryClient = useQueryClient();
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: getAllSessionsWithItems,
  });

  async function handleStatus(sessionId: number, status: "APPLIED" | "DISMISSED") {
    try {
      await updateSessionStatus(sessionId, status);
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast.success(`Session marked as ${status}.`);
    } catch {
      toast.error("Failed to update status.");
    }
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm animate-pulse">Loading history...</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="flex-1 overflow-auto">
        <header className="border-b px-8 py-5">
          <p className="label-xs">Rebalance History</p>
          <h1 className="mt-1 text-lg font-bold text-foreground">Past Rebalancing Sessions</h1>
        </header>
        <div className="p-8">
          <div className="card-surface p-12 text-center">
            <p className="text-muted-foreground text-[13px]">
              No rebalancing sessions yet. Go to the Dashboard and click "Save Rebalancing" to create one.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <header className="border-b px-8 py-5">
        <p className="label-xs">Rebalance History</p>
        <h1 className="mt-1 text-lg font-bold text-foreground">Past Rebalancing Sessions</h1>
      </header>

      <div className="p-8 space-y-6">
        {sessions.map((s, i) => (
          <div key={s.session_id} className="card-surface overflow-hidden">
            <div className="border-b px-5 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">Session #{i + 1}</p>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(s.created_at).toLocaleDateString("en-IN", {
                    day: "2-digit", month: "short", year: "numeric",
                  })}{" "}at{" "}
                  {new Date(s.created_at).toLocaleTimeString("en-IN", {
                    hour: "2-digit", minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3 text-right flex-wrap justify-end">
                <div>
                  <p className="label-xs">Portfolio Value</p>
                  <p className="text-sm font-bold tabular-nums text-foreground">{formatRupee(s.portfolio_value)}</p>
                </div>
                <div>
                  <p className="label-xs">Net Cash</p>
                  <p className="text-sm font-bold tabular-nums text-foreground">{formatRupee(s.net_cash_needed)}</p>
                </div>
                <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  s.status === "APPLIED"
                    ? "bg-buy-bg text-buy-foreground border-buy/20"
                    : s.status === "DISMISSED"
                    ? "bg-sell-bg text-sell-foreground border-sell/20"
                    : "bg-secondary text-muted-foreground border-border"
                }`}>
                  {s.status}
                </span>
                {s.status === "PENDING" && (
                  <>
                    <button
                      onClick={() => handleStatus(s.session_id, "APPLIED")}
                      className="press-effect rounded-md bg-buy-bg border border-buy/20 px-3 py-1 text-[11px] font-semibold text-buy-foreground hover:opacity-80 transition-opacity"
                    >
                      Apply
                    </button>
                    <button
                      onClick={() => handleStatus(s.session_id, "DISMISSED")}
                      className="press-effect rounded-md bg-sell-bg border border-sell/20 px-3 py-1 text-[11px] font-semibold text-sell-foreground hover:opacity-80 transition-opacity"
                    >
                      Dismiss
                    </button>
                  </>
                )}
                <button
                  onClick={() => exportCSV(s)}
                  className="press-effect flex items-center gap-1 rounded-md border px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-secondary transition-colors"
                >
                  <Download className="h-3 w-3" />
                  CSV
                </button>
              </div>
            </div>
            {s.items.length > 0 && (
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-secondary/30">
                    <th className="label-xs px-5 py-2 text-left">Fund</th>
                    <th className="label-xs px-5 py-2 text-center">Action</th>
                    <th className="label-xs px-5 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {s.items.map((it) => (
                    <tr key={it.item_id} className="border-b last:border-0 hover:bg-secondary/20">
                      <td className="text-table px-5 py-2 text-foreground">{it.fund_name}</td>
                      <td className="px-5 py-2 text-center"><ActionBadge type={it.action} /></td>
                      <td className="text-table tabular-nums px-5 py-2 text-right font-semibold text-foreground">
                        {formatRupee(it.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
