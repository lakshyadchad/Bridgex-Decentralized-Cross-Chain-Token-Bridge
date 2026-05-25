import { ArrowLeftRight, CheckCircle2, Coins, Send, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { formatUnits, parseUnits } from "viem";
import { useAccount, useBalance, useChainId, useReadContract, useSwitchChain, useWriteContract } from "wagmi";
import { bridgeEscrowAbi, chainOptions, erc20Abi, escrowAddresses, tokenAddresses } from "../contracts.js";

export default function Bridge() {
  const chainId = useChainId();
  const { address, isConnected } = useAccount();
  const { chains, switchChain } = useSwitchChain();
  const { writeContractAsync, isPending } = useWriteContract();
  const [sourceChain, setSourceChain] = useState(chainOptions[0].id);
  const [destinationChain, setDestinationChain] = useState(chainOptions[1].id);
  const [amount, setAmount] = useState("");
  const [lastTx, setLastTx] = useState(null);
  const [error, setError] = useState("");

  const balance = useBalance({ address, chainId: sourceChain, query: { enabled: Boolean(address) } });
  const escrowAddress = escrowAddresses[sourceChain];
  const tokenAddress = tokenAddresses[sourceChain];
  const amountValue = useMemo(() => {
    try {
      return parseUnits(amount || "0", 6);
    } catch (_error) {
      return 0n;
    }
  }, [amount]);
  const allowance = useReadContract({
    address: tokenAddress,
    abi: erc20Abi,
    functionName: "allowance",
    args: address && escrowAddress ? [address, escrowAddress] : undefined,
    chainId: Number(sourceChain),
    query: { enabled: Boolean(address && tokenAddress && escrowAddress) }
  });
  const needsApproval = amountValue > 0n && (allowance.data ?? 0n) < amountValue;
  const destinationOptions = useMemo(
    () => chainOptions.filter((chain) => chain.id !== Number(sourceChain)),
    [sourceChain]
  );

  async function ensureSourceNetwork() {
    if (Number(chainId) !== Number(sourceChain)) {
      await switchChain({ chainId: Number(sourceChain) });
    }
  }

  async function approveTransfer() {
    setError("");
    setLastTx(null);

    try {
      if (!address) throw new Error("Connect a wallet first.");
      if (!escrowAddress) throw new Error("Escrow contract address is not configured for this chain.");
      if (!tokenAddress) throw new Error("Original token address is not configured for this chain.");
      if (amountValue <= 0n) throw new Error("Enter an amount greater than zero.");
      await ensureSourceNetwork();

      const txHash = await writeContractAsync({
        address: tokenAddress,
        abi: erc20Abi,
        functionName: "approve",
        args: [escrowAddress, amountValue],
        chainId: Number(sourceChain)
      });
      setLastTx(txHash);
      await allowance.refetch();
    } catch (submitError) {
      setError(submitError.shortMessage || submitError.message);
    }
  }

  async function submitTransfer(event) {
    event.preventDefault();
    setError("");
    setLastTx(null);

    try {
      if (!address) throw new Error("Connect a wallet first.");
      if (!escrowAddress) throw new Error("Escrow contract address is not configured for this chain.");
      if (amountValue <= 0n) throw new Error("Enter an amount greater than zero.");
      if (needsApproval) throw new Error("Approve the escrow contract before locking tokens.");
      await ensureSourceNetwork();

      const txHash = await writeContractAsync({
        address: escrowAddress,
        abi: bridgeEscrowAbi,
        functionName: "lock",
        args: [amountValue, BigInt(destinationChain), address],
        chainId: Number(sourceChain)
      });
      setLastTx(txHash);
    } catch (submitError) {
      setError(submitError.shortMessage || submitError.message);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <section className="rounded-md border border-line bg-white p-5 shadow-soft">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Bridge Assets</h2>
            <p className="text-sm text-slate-500">Lock original tokens and mint wrapped tokens after validator consensus.</p>
          </div>
          <ArrowLeftRight className="text-ocean" size={24} aria-hidden="true" />
        </div>

        <form className="grid gap-5" onSubmit={submitTransfer}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Source Chain
              <select
                className="h-11 rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-ocean"
                value={sourceChain}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setSourceChain(next);
                  if (Number(destinationChain) === next) {
                    setDestinationChain(chainOptions.find((chain) => chain.id !== next)?.id || chainOptions[0].id);
                  }
                }}
              >
                {chainOptions.map((chain) => (
                  <option key={chain.id} value={chain.id}>{chain.name}</option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Destination Chain
              <select
                className="h-11 rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-ocean"
                value={destinationChain}
                onChange={(event) => setDestinationChain(Number(event.target.value))}
              >
                {destinationOptions.map((chain) => (
                  <option key={chain.id} value={chain.id}>{chain.name}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="grid gap-2 text-sm font-medium">
            Amount
            <div className="flex h-12 items-center rounded-md border border-line bg-white px-3 focus-within:border-ocean">
              <Coins size={18} className="mr-2 text-slate-400" aria-hidden="true" />
              <input
                className="w-full bg-transparent text-base outline-none"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <span className="text-sm font-semibold text-slate-500">USDC</span>
            </div>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!isConnected || isPending || !needsApproval}
              onClick={approveTransfer}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-ocean bg-white px-4 text-sm font-semibold text-ocean transition hover:bg-ocean hover:text-white disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
            >
              <CheckCircle2 size={17} aria-hidden="true" />
              {needsApproval ? "Approve Escrow" : "Approved"}
            </button>

            <button
              type="submit"
              disabled={!isConnected || isPending || needsApproval}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-ocean px-4 text-sm font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send size={17} aria-hidden="true" />
              {isPending ? "Submitting" : "Lock Tokens"}
            </button>
          </div>
        </form>

        {error ? <p className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
        {lastTx ? (
          <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 font-mono text-xs text-emerald-700">
            {lastTx}
          </p>
        ) : null}
      </section>

      <aside className="grid gap-4">
        <section className="rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="mb-3 flex items-center gap-2">
            <Wallet size={18} className="text-mint" aria-hidden="true" />
            <h3 className="font-semibold">Wallet</h3>
          </div>
          <dl className="grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Status</dt>
              <dd className="font-medium">{isConnected ? "Connected" : "Disconnected"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Network</dt>
              <dd className="font-medium">{chains.find((item) => item.id === chainId)?.name || chainId}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Balance</dt>
              <dd className="font-medium">
                {balance.data ? `${Number(formatUnits(balance.data.value, balance.data.decimals)).toFixed(4)} ${balance.data.symbol}` : "0"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-line bg-white p-4 shadow-soft">
          <h3 className="mb-3 font-semibold">Route Health</h3>
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Validators required</span>
              <span className="font-semibold">2 of 3</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Replay protection</span>
              <span className="font-semibold text-mint">Enabled</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Fraud monitor</span>
              <span className="font-semibold text-mint">Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Allowance</span>
              <span className="font-semibold text-mint">{needsApproval ? "Approval needed" : "Ready"}</span>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
