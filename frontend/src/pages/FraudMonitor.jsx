import { AlertTriangle, ShieldAlert } from "lucide-react";
import StatusPill from "../components/StatusPill.jsx";
import { useFraudAlerts, useTransfers } from "../hooks/useBridgeApi.js";

export default function FraudMonitor() {
  const alerts = useFraudAlerts();
  const failed = useTransfers("failed");
  const alertRows = alerts.data?.alerts || [];
  const failedRows = failed.data?.transfers || [];

  return (
    <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
      <section className="rounded-md border border-line bg-white p-4 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Fraud Alerts</h2>
            <p className="text-sm text-slate-500">Suspicious bridge activity recorded by backend monitors.</p>
          </div>
          <ShieldAlert className="text-plum" size={24} aria-hidden="true" />
        </div>

        <div className="grid gap-3">
          {alertRows.map((alert) => (
            <article key={alert.id} className="rounded-md border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-amber" aria-hidden="true" />
                  <h3 className="font-semibold">{alert.type}</h3>
                </div>
                <span className="rounded-md border border-line bg-panel px-2 py-1 text-xs font-semibold">
                  {alert.severity}
                </span>
              </div>
              <p className="mt-2 break-all font-mono text-xs text-slate-600">{alert.tx_id || alert.wallet || "system"}</p>
              <p className="mt-2 text-xs text-slate-500">{new Date(alert.created_at).toLocaleString()}</p>
            </article>
          ))}
          {alertRows.length === 0 ? <p className="py-10 text-center text-slate-500">No fraud alerts recorded.</p> : null}
        </div>
      </section>

      <section className="rounded-md border border-line bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold">Failed Transfers</h2>
        <div className="grid gap-3">
          {failedRows.map((transfer) => (
            <article key={transfer.tx_id} className="rounded-md border border-line p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-mono text-xs">{transfer.tx_id.slice(0, 18)}...</span>
                <StatusPill status={transfer.status} />
              </div>
              <p className="text-sm text-slate-600">{transfer.amount} units</p>
            </article>
          ))}
          {failedRows.length === 0 ? <p className="py-10 text-center text-slate-500">No failed transfers.</p> : null}
        </div>
      </section>
    </div>
  );
}
