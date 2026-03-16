import { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  icon?: ReactNode;
  variant?: "default" | "buy" | "sell";
}

export default function StatCard({ label, value, icon, variant = "default" }: StatCardProps) {
  const borderColor = {
    default: "border-l-primary/20",
    buy: "border-l-buy",
    sell: "border-l-sell",
  };

  return (
    <div className={`card-surface border-l-[3px] ${borderColor[variant]} p-5`}>
      <div className="flex items-center justify-between">
        <p className="label-xs">{label}</p>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <p className="mt-2 text-xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
