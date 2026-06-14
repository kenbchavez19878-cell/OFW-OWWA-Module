import { useState, useMemo, useEffect } from "react";
import {
  Search, Users, Plane, Shield, HandHeart,
  Download, ChevronDown, RefreshCw, AlertCircle,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { toast } from "sonner";
import { getProfilingData } from "../../api/clientApi";

interface DashboardRow {
  id: string;
  name: string;
  country: string;
  owwaStatus: "Active" | "Expired" | "N/A";
  assistanceStatus: "Assisted" | "Pending" | "None";
  registrationDate: string;
}

interface Props {
  records?: any[];
  loading?: boolean;
}

// ── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, accent, loading }: {
  label: string; value: number; icon: React.ElementType;
  accent: string; loading: boolean;
}) {
  const map: Record<string, { border: string; bg: string; icon: string }> = {
    blue:   { border: "border-l-blue-500",   bg: "bg-blue-50",   icon: "text-blue-600"   },
    green:  { border: "border-l-green-500",  bg: "bg-green-50",  icon: "text-green-600"  },
    purple: { border: "border-l-purple-500", bg: "bg-purple-50", icon: "text-purple-600" },
    orange: { border: "border-l-orange-500", bg: "bg-orange-50", icon: "text-orange-600" },
  };
  const c = map[accent];
  return (
    <div className={`bg-white border border-gray-100 border-l-4 ${c.border} rounded-2xl shadow-sm p-5`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-600">{label}</span>
        <div className={`size-9 rounded-xl ${c.bg} flex items-center justify-center`}>
          <Icon className={`size-4 ${c.icon}`} />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-900">
        {loading ? <span className="text-gray-300">—</span> : value.toLocaleString()}
      </p>
    </div>
  );
}

// ── OWWA badge ───────────────────────────────────────────────────────────────
function OwwaBadge({ status }: { status: string }) {
  const cls =
    status === "Active"  ? "bg-green-100 text-green-700 border-green-200" :
    status === "Expired" ? "bg-orange-100 text-orange-700 border-orange-200" :
                           "bg-gray-100 text-gray-600 border-gray-200";
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>{status}</span>;
}

const selectCls = "h-10 px-3 pr-8 border border-gray-200 rounded-xl text-sm bg-white text-gray-700 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

export function OFWServicesDashboard({ records: ext, loading: extLoading }: Props) {
  const [search,     setSearch]     = useState("");
  const [country,    setCountry]    = useState("all");
  const [owwa,       setOwwa]       = useState("all");
  const [assistance, setAssistance] = useState("all");
  const [rows,       setRows]       = useState<DashboardRow[]>([]);
  const [fetching,   setFetching]   = useState(true);

  const loading = extLoading ?? fetching;

  const mapRow = (r: any): DashboardRow => ({
    id:   String(r.client_id || r.id),
    name: `${r.last_name || ""}, ${r.first_name || ""}`.trim() || "—",
    country: r.country_of_deployment || "Not Set",
    owwaStatus:
      r.owwa_membership_status === "Active"  ? "Active"  :
      r.owwa_membership_status === "Expired" ? "Expired" : "N/A",
    assistanceStatus: "None",
    registrationDate: r.created_at ? new Date(r.created_at).toLocaleDateString("en-PH") : "—",
  });

  const fetch = async () => {
    setFetching(true);
    try {
      const res: any = await getProfilingData();
      const list: any[] = Array.isArray(res?.data) ? res.data
        : Array.isArray(res?.results) ? res.results : [];
      setRows(list.map(mapRow));
    } catch { setRows([]); }
    finally { setFetching(false); }
  };

  useEffect(() => { if (!ext?.length) fetch(); }, []);

  const tableData = ext?.length ? ext.map(mapRow) : rows;

  const countries = useMemo(() => [...new Set(tableData.map(r => r.country))].sort(), [tableData]);

  const filtered = useMemo(() => tableData.filter(r => {
    const q = search.toLowerCase();
    return (
      (r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)) &&
      (country    === "all" || r.country        === country)    &&
      (owwa       === "all" || r.owwaStatus      === owwa)       &&
      (assistance === "all" || r.assistanceStatus === assistance)
    );
  }), [tableData, search, country, owwa, assistance]);

  const total    = tableData.length;
  const active   = tableData.filter(r => r.owwaStatus === "Active").length;
  const assisted = tableData.filter(r => r.assistanceStatus === "Assisted").length;
  const expired  = tableData.filter(r => r.owwaStatus === "Expired").length;

  const handleExport = () => {
    if (!filtered.length) { toast.error("No records to export"); return; }
    const headers = ["ID", "Name", "Country", "OWWA Status", "Assistance", "Registration Date"];
    const csv = [
      headers.join(","),
      ...filtered.map(r => [r.id, r.name, r.country, r.owwaStatus, r.assistanceStatus, r.registrationDate].join(","))
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `ofw-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success(`Exported ${filtered.length} records`);
  };

  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 py-8 space-y-6">

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard label="Total OFWs"    value={total}    icon={Users}    accent="blue"   loading={loading} />
          <StatCard label="OWWA Active"   value={active}   icon={Shield}   accent="green"  loading={loading} />
          <StatCard label="OWWA Expired"  value={expired}  icon={Plane}    accent="orange" loading={loading} />
          <StatCard label="Assisted"      value={assisted} icon={HandHeart}accent="purple" loading={loading} />
        </div>

        {/* ── Filters ───────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex flex-col lg:flex-row gap-3">

            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or ID…"
                className="w-full pl-10 pr-4 h-10 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            {/* Country */}
            <div className="relative">
              <select value={country} onChange={e => setCountry(e.target.value)} className={selectCls}>
                <option value="all">All Countries</option>
                {countries.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
            </div>

            {/* OWWA */}
            <div className="relative">
              <select value={owwa} onChange={e => setOwwa(e.target.value)} className={selectCls}>
                <option value="all">All OWWA Status</option>
                <option value="Active">Active</option>
                <option value="Expired">Expired</option>
                <option value="N/A">N/A</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Assistance */}
            <div className="relative">
              <select value={assistance} onChange={e => setAssistance(e.target.value)} className={selectCls}>
                <option value="all">All Assistance</option>
                <option value="Assisted">Assisted</option>
                <option value="Pending">Pending</option>
                <option value="None">None</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Refresh */}
            <button
              onClick={fetch}
              disabled={loading}
              className="flex items-center gap-2 h-10 px-4 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            {/* Export */}
            <button
              onClick={handleExport}
              className="flex items-center gap-2 h-10 px-5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
            >
              <Download className="size-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* ── Table ─────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {["ID", "Name", "Country", "OWWA Status", "Assistance", "Registered"].map(h => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <RefreshCw className="size-6 animate-spin text-blue-500 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Loading records…</p>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <AlertCircle className="size-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No records found</p>
                    </td>
                  </tr>
                ) : (
                  filtered.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-5 py-4 text-xs text-gray-500 font-mono">{r.id}</td>
                      <td className="px-5 py-4 text-sm font-semibold text-gray-900">{r.name}</td>
                      <td className="px-5 py-4 text-sm text-gray-700">{r.country}</td>
                      <td className="px-5 py-4"><OwwaBadge status={r.owwaStatus} /></td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
                          ${r.assistanceStatus === "Assisted" ? "bg-blue-100 text-blue-700 border-blue-200" :
                            r.assistanceStatus === "Pending"  ? "bg-yellow-100 text-yellow-700 border-yellow-200" :
                            "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {r.assistanceStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-500">{r.registrationDate}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer count */}
          {!loading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">
                Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of{" "}
                <span className="font-semibold text-gray-700">{total}</span> records
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
