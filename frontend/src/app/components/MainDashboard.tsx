import { useState, useEffect } from "react";
import { Users, Plane, Shield, UserPlus, TrendingUp, Globe, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { getProfilingData } from "../../api/clientApi";

interface MainDashboardProps {
  onNavigate?: (view: string) => void;
  userRole?: string;
}

const PIE_COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

// ── Shared card ──────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, icon: Icon, accent, loading,
}: {
  label: string; value: number; sub: string;
  icon: React.ElementType; accent: string; loading: boolean;
}) {
  const accentMap: Record<string, { border: string; bg: string; icon: string }> = {
    blue:   { border: "border-l-blue-500",   bg: "bg-blue-50",   icon: "text-blue-600"   },
    green:  { border: "border-l-green-500",  bg: "bg-green-50",  icon: "text-green-600"  },
    purple: { border: "border-l-purple-500", bg: "bg-purple-50", icon: "text-purple-600" },
    orange: { border: "border-l-orange-500", bg: "bg-orange-50", icon: "text-orange-600" },
  };
  const c = accentMap[accent] || accentMap.blue;
  return (
    <div className={`bg-white border border-gray-100 border-l-4 ${c.border} rounded-2xl shadow-sm p-5`}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-gray-600">{label}</span>
        <div className={`size-10 rounded-xl ${c.bg} flex items-center justify-center`}>
          <Icon className={`size-5 ${c.icon}`} />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1">
        {loading ? <span className="text-gray-300">—</span> : value.toLocaleString()}
      </p>
      <p className="text-xs text-gray-500">{sub}</p>
    </div>
  );
}

export function MainDashboard({ onNavigate, userRole }: MainDashboardProps) {
  const [totalOFW,    setTotalOFW]    = useState(0);
  const [activeOFW,   setActiveOFW]   = useState(0);
  const [newWeek,     setNewWeek]     = useState(0);
  const [owwaActive,  setOwwaActive]  = useState(0);
  const [countryData, setCountryData] = useState<{ name: string; value: number }[]>([]);
  const [typeData,    setTypeData]    = useState<{ name: string; value: number }[]>([]);
  const [loading,     setLoading]     = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res: any = await getProfilingData();
      const list: any[] = Array.isArray(res?.data) ? res.data
        : Array.isArray(res?.results) ? res.results : [];

      const today     = new Date();
      const weekAgo   = new Date(); weekAgo.setDate(today.getDate() - 7);

      setTotalOFW(list.length);
      setOwwaActive(list.filter(r => r.owwa_membership_status === "Active").length);
      setNewWeek(list.filter(r => r.created_at && new Date(r.created_at) >= weekAgo).length);
      setActiveOFW(list.filter(r => !r.contract_end || new Date(r.contract_end) >= today).length);

      const cc: Record<string, number> = {};
      list.forEach(r => { const c = r.country_of_deployment || "Others"; cc[c] = (cc[c] || 0) + 1; });
      setCountryData(Object.entries(cc).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value })));

      const tc: Record<string, number> = {};
      list.forEach(r => { const t = r.worker_type || "Unknown"; tc[t] = (tc[t] || 0) + 1; });
      setTypeData(Object.entries(tc).map(([name, value]) => ({ name, value })));
    } catch {
      // silently fallback to zeros
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const today = new Date().toLocaleDateString("en-PH", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-[1600px] mx-auto px-6 sm:px-8 py-8 space-y-8">

        {/* ── Page header ──────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">{today}</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* ── Stat cards ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard label="Total OFWs"    value={totalOFW}   sub="All registered records"   icon={Users}    accent="blue"   loading={loading} />
          <StatCard label="Active Abroad" value={activeOFW}  sub="Currently deployed"        icon={Plane}    accent="green"  loading={loading} />
          <StatCard label="New This Week" value={newWeek}    sub="Recent registrations"      icon={UserPlus} accent="purple" loading={loading} />
          <StatCard label="OWWA Members"  value={owwaActive} sub="Active memberships"        icon={Shield}   accent="orange" loading={loading} />
        </div>

        {/* ── Charts ───────────────────────────────────────────────────── */}
        {!loading && (countryData.length > 0 || typeData.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Country bar chart */}
            {countryData.length > 0 && (
              <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Globe className="size-5 text-blue-600" />
                  <h2 className="text-base font-semibold text-gray-900">OFWs by Country of Deployment</h2>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={countryData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{ borderRadius: "10px", border: "1px solid #e5e7eb", fontSize: 12 }}
                    />
                    <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} name="OFWs" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Worker type pie */}
            {typeData.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <TrendingUp className="size-5 text-purple-600" />
                  <h2 className="text-base font-semibold text-gray-900">Worker Type</h2>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={typeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      outerRadius={75}
                      innerRadius={30}
                    >
                      {typeData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e5e7eb", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* ── Empty state ──────────────────────────────────────────────── */}
        {!loading && totalOFW === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
            <div className="size-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="size-8 text-blue-400" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-2">No OFW records yet</h3>
            <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
              Start by adding OFW profiles to see statistics and charts here.
            </p>
            <button
              onClick={() => onNavigate?.("ofw-services")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
            >
              <Plane className="size-4" />
              Go to OFW / OWWA Services
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
