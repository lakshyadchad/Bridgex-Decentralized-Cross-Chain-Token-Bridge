export default function StatusPill({ status }) {
  const classes = {
    observed: "bg-sky-50 text-sky-700 border-sky-200",
    minted: "bg-emerald-50 text-emerald-700 border-emerald-200",
    failed: "bg-rose-50 text-rose-700 border-rose-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200"
  };

  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold ${classes[status] || classes.pending}`}>
      {status || "pending"}
    </span>
  );
}
