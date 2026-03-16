import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BarChart3, Wallet, History, Settings, ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const links = [
  { to: "/", label: "Dashboard", icon: BarChart3 },
  { to: "/investments", label: "Current Investments", icon: Wallet },
  { to: "/history", label: "Rebalance History", icon: History },
  { to: "/edit-model", label: "Edit Model", icon: Settings },
];

const CLIENT_NAMES: Record<string, string> = {
  C001: "Amit Sharma",
  C002: "Priya Mehta",
  C003: "Rahul Verma",
};

export default function AppSidebar() {
  const location = useLocation();
  const [selectedClient, setSelectedClient] = useState("C001");
  const [open, setOpen] = useState(false);

  const { data: clients = ["C001"] } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const res = await fetch("http://localhost:3001/api/clients");
      return res.json() as Promise<string[]>;
    },
  });

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-sidebar">
      <div className="flex items-center gap-2 border-b px-6 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
          <BarChart3 className="h-4 w-4 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">RebalanceIQ</p>
          <p className="text-[11px] text-muted-foreground">Portfolio Advisor</p>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-colors press-effect ${
                active
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          );
        })}
      </nav>
      <div className="border-t px-4 py-4">
        <p className="label-xs mb-1">Client</p>
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="w-full flex items-center justify-between rounded-md border px-3 py-2 text-left hover:bg-secondary transition-colors"
          >
            <div>
              <p className="text-sm font-semibold text-foreground">{CLIENT_NAMES[selectedClient] ?? selectedClient}</p>
              <p className="text-[11px] text-muted-foreground">{selectedClient} · Wealth Builder 2025</p>
            </div>
            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div className="absolute bottom-full mb-1 w-full rounded-md border bg-popover shadow-md z-50">
              {clients.map((id) => (
                <button
                  key={id}
                  onClick={() => { setSelectedClient(id); setOpen(false); }}
                  className={`w-full px-3 py-2 text-left text-[13px] hover:bg-secondary transition-colors ${
                    id === selectedClient ? "font-semibold text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {CLIENT_NAMES[id] ?? id} <span className="text-[11px]">{id}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
