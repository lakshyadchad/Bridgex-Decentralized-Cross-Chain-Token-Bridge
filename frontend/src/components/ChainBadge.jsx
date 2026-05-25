import { chainOptions } from "../contracts.js";

export default function ChainBadge({ chainId }) {
  const chain = chainOptions.find((item) => Number(item.id) === Number(chainId));
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-panel px-2 py-1 text-xs font-medium text-slate-700">
      {chain?.name || `Chain ${chainId}`}
    </span>
  );
}
