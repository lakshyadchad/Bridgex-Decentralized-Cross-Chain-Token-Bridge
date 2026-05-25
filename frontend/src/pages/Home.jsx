import { AlertTriangle, Coins, Network, ShieldCheck } from "lucide-react";
import ChainBadge from "../components/ChainBadge.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusPill from "../components/StatusPill.jsx";
import { chainOptions } from "../contracts.js";
import { useBridgeStats, useFraudAlerts, useTransfers } from "../hooks/useBridgeApi.js";

function formatAmount(value) {
  if (!value) return "0";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : value;
}

export default function Home() {
  const stats = useBridgeStats();
  const transfers = useTransfers();
  const alerts = useFraudAlerts();
  const recentTransfers = transfers.data?.transfers || [];
  const recentAlerts = alerts.data?.alerts || [];

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Supported Chains" value={chainOptions.length} tone="ocean" icon={Network} />
        <StatCard label="Transfers" value={stats.data?.transfers ?? "0"} tone="mint" icon={ShieldCheck} />
        <StatCard label="Total Volume" value={formatAmount(stats.data?.total_volume)} tone="amber" icon={Coins} />
        <StatCard label="Fraud Alerts" value={recentAlerts.length} tone="plum" icon={AlertTriangle} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Recent Transfers</h2>
            <span className="text-xs text-slate-500">Live from relayer state</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Tx ID</th>
                  <th className="py-3 pr-4">Route</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentTransfers.slice(0, 6).map((transfer) => (
                  <tr key={transfer.tx_id}>
                    <td className="py-3 pr-4 font-mono text-xs">{transfer.tx_id.slice(0, 14)}...</td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <ChainBadge chainId={transfer.source_chain} />
                        <span className="text-slate-400">to</span>
                        <ChainBadge chainId={transfer.destination_chain} />
                      </div>
                    </td>
                    <td className="py-3 pr-4">{formatAmount(transfer.amount)}</td>
                    <td className="py-3 pr-4"><StatusPill status={transfer.status} /></td>
                  </tr>
                ))}
                {recentTransfers.length === 0 ? (
                  <tr>
                    <td className="py-8 text-center text-slate-500" colSpan="4">No transfers indexed yet.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Supported Networks</h2>
            <span className="text-xs text-slate-500">Configurable by env</span>
          </div>
          <div className="grid gap-3">
            {chainOptions.map((chain) => (
              <div key={chain.id} className="flex items-center justify-between rounded-md border border-line p-3">
                <div>
                  <p className="font-medium">{chain.name}</p>
                  <p className="text-xs text-slate-500">Chain ID {chain.id}</p>
                </div>
                <span className="rounded-md bg-mint/10 px-2 py-1 text-xs font-semibold text-mint">{chain.symbol}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
