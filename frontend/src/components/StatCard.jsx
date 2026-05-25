export default function StatCard({ label, value, tone = "ocean", icon: Icon }) {
  const tones = {
    ocean: "text-ocean bg-ocean/10",
    mint: "text-mint bg-mint/10",
    amber: "text-amber bg-amber/10",
    plum: "text-plum bg-plum/10"
  };

  return (
    <section className="rounded-md border border-line bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
        </div>
        {Icon ? (
          <div className={`flex h-10 w-10 items-center justify-center rounded-md ${tones[tone]}`}>
            <Icon size={19} aria-hidden="true" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
