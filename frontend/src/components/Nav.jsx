import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Activity, AlertTriangle, ArrowLeftRight, LayoutDashboard, Search } from "lucide-react";
import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/bridge", label: "Bridge", icon: ArrowLeftRight },
  { to: "/explorer", label: "Explorer", icon: Search },
  { to: "/fraud", label: "Fraud Monitor", icon: AlertTriangle }
];

export default function Nav() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink text-white">
            <Activity size={21} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-ink">BridgeX</h1>
            <p className="text-xs text-slate-500">Decentralized cross-chain bridge</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  "inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition",
                  isActive
                    ? "border-ocean bg-ocean text-white"
                    : "border-line bg-white text-slate-700 hover:border-ocean hover:text-ocean"
                ].join(" ")
              }
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <ConnectButton chainStatus="icon" accountStatus="address" showBalance={false} />
      </div>
    </header>
  );
}
