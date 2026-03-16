interface ActionBadgeProps {
  type: "BUY" | "SELL" | "REVIEW";
}

export default function ActionBadge({ type }: ActionBadgeProps) {
  const styles = {
    BUY: "bg-buy-bg text-buy-foreground border-buy/20",
    SELL: "bg-sell-bg text-sell-foreground border-sell/20",
    REVIEW: "bg-review-bg text-review-foreground border-review/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[type]}`}
    >
      {type}
    </span>
  );
}
