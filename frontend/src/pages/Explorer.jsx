import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import ChainBadge from "../components/ChainBadge.jsx";
import StatusPill from "../components/StatusPill.jsx";
import { useTransfers } from "../hooks/useBridgeApi.js";

const emptyTransfers = [];

export default function Explorer() {
  const [query, setQuery] = useState("");
  const transfers = useTransfers();
  const rows = transfers.data?.transfers || emptyTransfers;
  const filtered = useMemo(() => {
    const text = query.toLowerCase().trim();
    if (!text) return rows;
    return rows.filter((transfer) =>
      [transfer.tx_id, transfer.sender, transfer.recipient, transfer.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    );
  }, [query, rows]);

  return (
    <section className="rounded-md border border-line bg-white p-4 shadow-soft">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Bridge Explorer</h2>
          <p className="text-sm text-slate-500">Track transfers, validator outcomes, and execution status.</p>
        </div>
        <label className="flex h-10 min-w-72 items-center rounded-md border border-line px-3 focus-within:border-ocean">
          <Search size={16} className="mr-2 text-slate-400" aria-hidden="true" />
          <input
            className="w-full bg-transparent text-sm outline-none"
            placeholder="Search tx, wallet, status"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-slate-500">
            <tr>
              <th className="py-3 pr-4">Tx ID</th>
              <th className="py-3 pr-4">Source</th>
              <th className="py-3 pr-4">Destination</th>
              <th className="py-3 pr-4">Amount</th>
              <th className="py-3 pr-4">Timestamp</th>
              <th className="py-3 pr-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((transfer) => (
              <tr key={transfer.tx_id}>
                <td className="py-3 pr-4 font-mono text-xs">{transfer.tx_id}</td>
                <td className="py-3 pr-4"><ChainBadge chainId={transfer.source_chain} /></td>
                <td className="py-3 pr-4"><ChainBadge chainId={transfer.destination_chain} /></td>
                <td className="py-3 pr-4">{transfer.amount}</td>
                <td className="py-3 pr-4 text-slate-600">
                  {transfer.event_timestamp ? new Date(transfer.event_timestamp).toLocaleString() : "-"}
                </td>
                <td className="py-3 pr-4"><StatusPill status={transfer.status} /></td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td className="py-8 text-center text-slate-500" colSpan="6">No matching transfers.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
