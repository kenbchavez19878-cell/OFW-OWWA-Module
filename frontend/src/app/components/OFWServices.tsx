import { useState } from "react";
import { LayoutDashboard, Users, Building2 } from "lucide-react";
import { OFWServicesDashboard } from "./OFWServicesDashboard";
import OFWProfiling from "./OFWProfiling";
import { OWWAOfficerOrganization } from "./OWWAOfficerOrganization";

const subModules = [
  { id: "dashboard",    label: "Dashboard",                icon: LayoutDashboard },
  { id: "ofw-profiling",label: "OFW Profiling",            icon: Users           },
  { id: "owwa-officers",label: "OWWA Officer Organization", icon: Building2       },
];

export function OFWServices() {
  const [active, setActive] = useState("dashboard");

  const current = subModules.find(m => m.id === active);

  return (
    <div className="h-full flex flex-col bg-gray-50">

      {/* ── Section header ──────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-6 sm:px-8 pt-6 pb-0">
        <h1 className="text-xl font-bold text-gray-900 mb-4">
          OFW / OWWA Services
        </h1>

        {/* Tab bar */}
        <div className="flex gap-1 -mb-px">
          {subModules.map(({ id, label, icon: Icon }) => {
            const isActive = active === id;
            return (
              <button
                key={id}
                onClick={() => setActive(id)}
                className={`
                  flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
                  ${isActive
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"}
                `}
              >
                <Icon className="size-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Content ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden">
        {active === "dashboard"     && <OFWServicesDashboard />}
        {active === "ofw-profiling" && <OFWProfiling />}
        {active === "owwa-officers" && <OWWAOfficerOrganization />}
      </div>

    </div>
  );
}
