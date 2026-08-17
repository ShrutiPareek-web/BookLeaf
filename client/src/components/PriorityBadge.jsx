const STYLES = {
  CRITICAL: "bg-red-100 text-red-700",
  HIGH: "bg-orange-100 text-orange-700",
  MEDIUM: "bg-yellow-100 text-yellow-700",
  LOW: "bg-slate-100 text-slate-600",
};

export default function PriorityBadge({ priority }) {
  const cls = STYLES[priority] || "bg-slate-100 text-slate-600";
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {priority}
    </span>
  );
}
