import { useState, useEffect } from "react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  Search, ChevronDown, Plus, X, Eye, Edit,
  Globe, Ship, Briefcase, MapPin, User, Check, AlertCircle,
} from "lucide-react";
import {
  FormField, TextInput, SelectInput, TextArea,
  DateInput, RadioGroup,
} from "./AssistanceFormComponents";
import { toast } from "sonner";
import { ClientSearchWidget } from "./ClientSearchWidget";
import { getProfilingData, saveClientProfile, updateClientProfile } from "../../api/clientApi";

// ── Types ────────────────────────────────────────────────────────────────────
interface OFWRecord {
  id: string;
  dbId?: string;
  rawFirstName?: string;
  rawLastName?: string;
  name: string;
  country: string;
  workerType: "Land-based" | "Sea-based";
  owwaStatus: "Active" | "Expired" | "N/A";
  status: string;
  avatar: string;
  agency?: string;
  occupation?: string;
  birthDate?: string;
  gender?: string;
  civilStatus?: string;
  nationality?: string;
  phone?: string;
  email?: string;
  address?: string;
  contractStart?: string;
  contractEnd?: string;
  owwaMembershipNo?: string;
  owwaValidityDate?: string;
  emergencyContactName?: string;
  emergencyRelationship?: string;
  emergencyContactNumber?: string;
}

const EMPTY_FORM = {
  firstName: "", lastName: "", birthDate: "", gender: "", civilStatus: "",
  nationality: "Filipino", contactNumber: "", email: "", address: "",
  workerType: "land-based" as "land-based" | "sea-based" | "",
  country: "", occupation: "", agency: "",
  contractStartDate: "", contractEndDate: "",
  owwaMembershipStatus: "active", owwaMembershipNo: "", owwaValidityDate: "",
  emergencyContactName: "", emergencyRelationship: "", emergencyContactNumber: "",
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatDate = (s?: string) => {
  if (!s) return "N/A";
  try { return new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }); }
  catch { return s; }
};

const mapBackend = (r: any): OFWRecord => ({
  id: String(r.client_id || r.id),
  dbId: r.client_id || r.id,
  rawFirstName: r.first_name || "",
  rawLastName: r.last_name || "",
  name: `${r.last_name || ""}, ${r.first_name || ""}`.trim() || "—",
  country: r.country_of_deployment || "—",
  workerType: r.worker_type === "Sea-based" ? "Sea-based" : "Land-based",
  owwaStatus: r.owwa_membership_status === "Active" ? "Active" : r.owwa_membership_status === "Expired" ? "Expired" : "N/A",
  status: "Active",
  avatar: (r.first_name?.[0] || "O") + (r.last_name?.[0] || "F"),
  agency: r.recruitment_agency || undefined,
  occupation: r.occupation_position || undefined,
  birthDate: r.birth_date || undefined,
  gender: r.gender || undefined,
  civilStatus: r.civil_status || undefined,
  nationality: r.nationality || "Filipino",
  phone: r.phone_number || undefined,
  email: r.email || undefined,
  address: r.address || undefined,
  contractStart: r.contract_start || undefined,
  contractEnd: r.contract_end || undefined,
  owwaMembershipNo: r.membership_number || undefined,
  owwaValidityDate: r.validity_date || undefined,
  emergencyContactName: r.emergency_contact_name || undefined,
  emergencyRelationship: r.relationship || undefined,
  emergencyContactNumber: r.emergency_contact_number || undefined,
});

const COUNTRY_MAP: Record<string, string> = {
  "saudi-arabia": "Saudi Arabia", "uae": "UAE", "hong-kong": "Hong Kong",
  "singapore": "Singapore", "qatar": "Qatar",
  "international-waters": "International Waters", "others": "Others",
};
const COUNTRY_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(COUNTRY_MAP).map(([k, v]) => [v, k])
);
const REL_MAP: Record<string, string> = {
  spouse: "Spouse", parent: "Parent", sibling: "Sibling", child: "Child", others: "Others",
};
const REL_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(REL_MAP).map(([k, v]) => [v.toLowerCase(), k])
);

// ── Component ─────────────────────────────────────────────────────────────────
export default function OFWProfiling() {
  const [ofws, setOfws]               = useState<OFWRecord[]>([]);
  const [loading, setLoading]         = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [workerFilter, setWorkerFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [owwaFilter, setOwwaFilter]   = useState("all");

  // Modal state — no nested component, so no remount on keystroke
  const [viewOFW, setViewOFW]         = useState<OFWRecord | null>(null);
  const [showForm, setShowForm]       = useState(false);
  const [editId, setEditId]           = useState<string | null>(null);
  const [formData, setFormData]       = useState({ ...EMPTY_FORM });

  // ── Data loading ─────────────────────────────────────────────────────────
  const loadOFWs = async () => {
    setLoading(true);
    try {
      const res: any = await getProfilingData();
      const raw = res?.data ?? res?.results ?? [];
      setOfws(Array.isArray(raw) ? raw.map(mapBackend) : []);
    } catch { setOfws([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadOFWs(); }, []);

  // ── Filters ───────────────────────────────────────────────────────────────
  const filtered = ofws.filter(o => {
    const q = searchQuery.toLowerCase();
    return (
      (o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)) &&
      (workerFilter  === "all" || o.workerType.toLowerCase() === workerFilter) &&
      (countryFilter === "all" || o.country === countryFilter) &&
      (owwaFilter    === "all" || o.owwaStatus === owwaFilter)
    );
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openAdd = () => { setFormData({ ...EMPTY_FORM }); setEditId(null); setShowForm(true); };
  const openEdit = (o: OFWRecord) => {
    setFormData({
      firstName: o.rawFirstName || "", lastName: o.rawLastName || "",
      birthDate: o.birthDate || "", gender: o.gender || "",
      civilStatus: o.civilStatus || "", nationality: o.nationality || "Filipino",
      contactNumber: o.phone || "", email: o.email || "", address: o.address || "",
      workerType: o.workerType.toLowerCase() as "land-based" | "sea-based",
      country: COUNTRY_REVERSE[o.country] || o.country || "",
      occupation: o.occupation || "", agency: o.agency || "",
      contractStartDate: o.contractStart || "", contractEndDate: o.contractEnd || "",
      owwaMembershipStatus: o.owwaStatus === "Active" ? "active" : o.owwaStatus === "Expired" ? "expired" : "not-member",
      owwaMembershipNo: o.owwaMembershipNo || "", owwaValidityDate: o.owwaValidityDate || "",
      emergencyContactName: o.emergencyContactName || "",
      emergencyRelationship: REL_REVERSE[o.emergencyRelationship?.toLowerCase() || ""] || "",
      emergencyContactNumber: o.emergencyContactNumber || "",
    });
    setEditId(String(o.dbId || o.id));
    setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditId(null); };

  const fd = formData;
  const set = (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFormData(prev => ({ ...prev, [k]: e.target.value }));
  const setVal = (k: keyof typeof EMPTY_FORM, v: string) =>
    setFormData(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId && !fd.firstName.trim()) { toast.error("First name is required"); return; }
    if (!editId && !fd.lastName.trim())  { toast.error("Last name is required"); return; }
    if (!fd.country) { toast.error("Country of deployment is required"); return; }
    if (!fd.workerType) { toast.error("Worker type is required"); return; }

    const payload: Record<string, string> = {
      first_name: fd.firstName.trim(),
      last_name: fd.lastName.trim(),
      worker_type: fd.workerType === "sea-based" ? "Sea-based" : "Land-based",
      country_of_deployment: COUNTRY_MAP[fd.country] || fd.country || "Others",
      occupation_position: fd.occupation.trim(),
      recruitment_agency: fd.agency.trim(),
      owwa_membership_status: fd.owwaMembershipStatus === "active" ? "Active" : fd.owwaMembershipStatus === "expired" ? "Expired" : "Not a Member",
      emergency_contact_name: fd.emergencyContactName.trim(),
      relationship: REL_MAP[fd.emergencyRelationship] || "Others",
      emergency_contact_number: fd.emergencyContactNumber.trim(),
    };
    if (fd.birthDate)          payload.birth_date        = fd.birthDate;
    if (fd.gender)             payload.gender            = fd.gender;
    if (fd.civilStatus)        payload.civil_status      = fd.civilStatus;
    if (fd.nationality)        payload.nationality       = fd.nationality;
    if (fd.contactNumber)      payload.phone_number      = fd.contactNumber.trim();
    if (fd.email)              payload.email             = fd.email.trim();
    if (fd.address)            payload.address           = fd.address.trim();
    if (fd.contractStartDate)  payload.contract_start    = fd.contractStartDate;
    if (fd.contractEndDate)    payload.contract_end      = fd.contractEndDate;
    if (fd.owwaMembershipStatus === "active") {
      if (fd.owwaMembershipNo)   payload.membership_number = fd.owwaMembershipNo.trim();
      if (fd.owwaValidityDate)   payload.validity_date     = fd.owwaValidityDate;
    }

    try {
      if (editId) {
        await updateClientProfile(editId, { ...payload, client_id: editId });
        toast.success("OFW profile updated!");
      } else {
        const initials = `${fd.firstName[0] || "O"}${fd.lastName[0] || "F"}`.toUpperCase();
        await saveClientProfile({ ...payload, client_id: `${initials}-${Date.now()}` });
        toast.success("OFW profile saved!");
      }
      closeForm();
      loadOFWs();
    } catch (err: any) {
      toast.error("Save failed: " + (err?.response?.data?.detail || JSON.stringify(err?.response?.data) || err.message));
    }
  };

  // ── Badge helper ──────────────────────────────────────────────────────────
  const OwwaBadge = ({ s }: { s: string }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
      ${s === "Active" ? "bg-green-100 text-green-700 border-green-200" :
        s === "Expired" ? "bg-orange-100 text-orange-700 border-orange-200" :
        "bg-gray-100 text-gray-600 border-gray-200"}`}>{s}</span>
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-[1400px] mx-auto px-5 py-5 space-y-4">

        {/* ── Filters row ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <input
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name or OFW ID…"
                className="w-full pl-10 pr-4 h-10 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Worker type */}
              <div className="relative">
                <select value={workerFilter} onChange={e => setWorkerFilter(e.target.value)}
                  className="h-10 pl-3 pr-8 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all">
                  <option value="all">All Worker Types</option>
                  <option value="land-based">Land-based</option>
                  <option value="sea-based">Sea-based</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
              </div>
              {/* Country */}
              <div className="relative">
                <select value={countryFilter} onChange={e => setCountryFilter(e.target.value)}
                  className="h-10 pl-3 pr-8 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all">
                  <option value="all">All Countries</option>
                  <option value="Saudi Arabia">Saudi Arabia</option>
                  <option value="UAE">UAE</option>
                  <option value="Hong Kong">Hong Kong</option>
                  <option value="Singapore">Singapore</option>
                  <option value="Qatar">Qatar</option>
                  <option value="International Waters">International Waters</option>
                  <option value="Others">Others</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
              </div>
              {/* OWWA */}
              <div className="relative">
                <select value={owwaFilter} onChange={e => setOwwaFilter(e.target.value)}
                  className="h-10 pl-3 pr-8 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all">
                  <option value="all">All OWWA Status</option>
                  <option value="Active">Active</option>
                  <option value="Expired">Expired</option>
                  <option value="N/A">N/A</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
              </div>
              <button onClick={openAdd}
                className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-2">
                <Plus className="size-4" /> Add New OFW
              </button>
            </div>
          </div>
        </div>

        {/* ── Table ────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {["OFW Details", "Country / Type", "Agency / Occupation", "OWWA Status", "Status", ""].map(h => (
                    <th key={h} className={`px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === "" ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <div className="size-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Loading…</p>
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <AlertCircle className="size-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-500">No OFW records found</p>
                  </td></tr>
                ) : filtered.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9 border border-gray-100">
                          <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-bold">{o.avatar}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{o.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{o.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-900">{o.country}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {o.workerType === "Sea-based" ? <Ship className="size-3.5 text-gray-400" /> : <Globe className="size-3.5 text-gray-400" />}
                        <p className="text-xs text-gray-500">{o.workerType}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-900">{o.agency || "—"}</p>
                      <p className="text-xs text-gray-500">{o.occupation || "—"}</p>
                    </td>
                    <td className="px-5 py-4"><OwwaBadge s={o.owwaStatus} /></td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">{o.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setViewOFW(o)} className="size-8 flex items-center justify-center rounded-lg hover:bg-blue-50 transition-colors">
                          <Eye className="size-4 text-blue-600" />
                        </button>
                        <button onClick={() => openEdit(o)} className="size-8 flex items-center justify-center rounded-lg hover:bg-green-50 transition-colors">
                          <Edit className="size-4 text-green-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of <span className="font-semibold text-gray-700">{ofws.length}</span> records</p>
            </div>
          )}
        </div>

      </div>

      {/* ── View Profile Modal — inline, no nested component ─────────── */}
      {viewOFW && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setViewOFW(null)}>
          <div className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border border-gray-100" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="bg-gray-50 border-b border-gray-100 p-6 relative">
              <button onClick={() => setViewOFW(null)} className="absolute top-4 right-4 size-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-200 transition-colors">
                <X className="size-4" />
              </button>
              <div className="flex items-start gap-4">
                <Avatar className="size-16 border-4 border-blue-100">
                  <AvatarFallback className="bg-blue-100 text-blue-700 text-xl font-bold">{viewOFW.avatar}</AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{viewOFW.name}</h2>
                  <p className="text-sm text-gray-500 font-mono">{viewOFW.id}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <OwwaBadge s={viewOFW.owwaStatus} />
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                      {viewOFW.workerType === "Sea-based" ? <Ship className="size-3" /> : <Globe className="size-3" />}
                      {viewOFW.workerType}
                    </span>
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">{viewOFW.country}</span>
                  </div>
                </div>
              </div>
            </div>
            {/* Body */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal */}
              <section>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">Personal Information</h3>
                <dl className="space-y-2">
                  {[
                    ["Birth Date", formatDate(viewOFW.birthDate)],
                    ["Gender", viewOFW.gender || "N/A"],
                    ["Civil Status", viewOFW.civilStatus || "N/A"],
                    ["Nationality", viewOFW.nationality || "N/A"],
                    ["Phone", viewOFW.phone || "N/A"],
                    ["Email", viewOFW.email || "N/A"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium text-right max-w-[55%] break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                {viewOFW.address && (
                  <div className="mt-2 text-sm">
                    <dt className="text-gray-500 mb-0.5">Address</dt>
                    <dd className="text-gray-900">{viewOFW.address}</dd>
                  </div>
                )}
              </section>
              {/* Employment */}
              <section>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">Employment</h3>
                <dl className="space-y-2">
                  {[
                    ["Occupation", viewOFW.occupation || "N/A"],
                    ["Agency", viewOFW.agency || "N/A"],
                    ["Contract Start", formatDate(viewOFW.contractStart)],
                    ["Contract End", formatDate(viewOFW.contractEnd)],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-5 mb-3">OWWA Membership</h3>
                <dl className="space-y-2">
                  {[
                    ["Membership No.", viewOFW.owwaMembershipNo || "N/A"],
                    ["Validity Date", formatDate(viewOFW.owwaValidityDate)],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-5 mb-3">Emergency Contact</h3>
                <dl className="space-y-2">
                  {[
                    ["Name", viewOFW.emergencyContactName || "N/A"],
                    ["Relationship", viewOFW.emergencyRelationship || "N/A"],
                    ["Number", viewOFW.emergencyContactNumber || "N/A"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
            <div className="px-6 pb-6 flex justify-end gap-3">
              <button onClick={() => { setViewOFW(null); openEdit(viewOFW); }}
                className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-2">
                <Edit className="size-4" /> Edit
              </button>
              <button onClick={() => setViewOFW(null)}
                className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Form Modal — inline, no nested component ──────── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={closeForm}>
          <div className="bg-white max-w-3xl w-full max-h-[92vh] overflow-hidden rounded-2xl shadow-2xl border border-gray-100 flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 flex-shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-900">{editId ? "Edit OFW Profile" : "Add New OFW Profile"}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{editId ? "Update overseas worker information" : "Register a new overseas Filipino worker profile"}</p>
              </div>
              <button onClick={closeForm} className="size-8 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                <X className="size-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-7 py-6 space-y-5">

              {/* Client profiling search */}
              <div className="bg-blue-50 border-l-4 border-l-blue-500 rounded-xl p-4">
                <ClientSearchWidget />
              </div>

              {/* Personal Information */}
              <section className="bg-blue-50 p-5 rounded-xl border-l-4 border-l-blue-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-blue-100 rounded-lg flex items-center justify-center"><User className="size-4 text-blue-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Personal Information</p><p className="text-xs text-gray-500">Worker's basic details</p></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="First Name" required><TextInput placeholder="Given name" value={fd.firstName} onChange={e => setFormData(p => ({ ...p, firstName: e.target.value }))} required /></FormField>
                  <FormField label="Last Name" required><TextInput placeholder="Family surname" value={fd.lastName} onChange={e => setFormData(p => ({ ...p, lastName: e.target.value }))} required /></FormField>
                  <FormField label="Birth Date"><DateInput value={fd.birthDate} onChange={e => setFormData(p => ({ ...p, birthDate: e.target.value }))} /></FormField>
                  <FormField label="Gender">
                    <SelectInput options={[{value:"Male",label:"Male"},{value:"Female",label:"Female"},{value:"Other",label:"Other"}]} value={fd.gender} onChange={e => setFormData(p => ({ ...p, gender: e.target.value }))} />
                  </FormField>
                  <FormField label="Civil Status">
                    <SelectInput options={[{value:"Single",label:"Single"},{value:"Married",label:"Married"},{value:"Divorced",label:"Divorced"},{value:"Widowed",label:"Widowed"},{value:"Separated",label:"Separated"}]} value={fd.civilStatus} onChange={e => setFormData(p => ({ ...p, civilStatus: e.target.value }))} />
                  </FormField>
                  <FormField label="Nationality">
                    <SelectInput options={[{value:"Filipino",label:"Filipino"},{value:"American",label:"American"},{value:"Chinese",label:"Chinese"},{value:"Japanese",label:"Japanese"},{value:"Korean",label:"Korean"},{value:"Indian",label:"Indian"},{value:"Other",label:"Other"}]} value={fd.nationality} onChange={e => setFormData(p => ({ ...p, nationality: e.target.value }))} />
                  </FormField>
                  <FormField label="Contact Number"><TextInput type="tel" placeholder="09XXXXXXXXX" value={fd.contactNumber} onChange={e => setFormData(p => ({ ...p, contactNumber: e.target.value }))} /></FormField>
                  <FormField label="Email"><TextInput type="email" placeholder="email@example.com" value={fd.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} /></FormField>
                </div>
                <div className="mt-4">
                  <FormField label="Address"><TextArea placeholder="Full home address" value={fd.address} onChange={e => setFormData(p => ({ ...p, address: e.target.value }))} /></FormField>
                </div>
              </section>

              {/* Employment Details */}
              <section className="bg-purple-50 p-5 rounded-xl border-l-4 border-l-purple-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-purple-100 rounded-lg flex items-center justify-center"><Globe className="size-4 text-purple-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Employment Details</p><p className="text-xs text-gray-500">Overseas work information</p></div>
                </div>
                <div className="space-y-4">
                  <FormField label="Worker Type" required helperText="Land-based or sea-based worker">
                    <RadioGroup name="workerType" value={fd.workerType}
                      onChange={v => setFormData(p => ({ ...p, workerType: v as "land-based" | "sea-based" }))}
                      options={[
                        { value: "land-based", label: "Land-based OFW", description: "Factories, offices, domestic work, etc." },
                        { value: "sea-based", label: "Sea-based OFW (Seafarer)", description: "Ships, vessels, maritime industry" },
                      ]} />
                  </FormField>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="Country of Deployment" required>
                      <SelectInput options={[
                        {value:"saudi-arabia",label:"Saudi Arabia"},{value:"uae",label:"United Arab Emirates"},
                        {value:"hong-kong",label:"Hong Kong"},{value:"singapore",label:"Singapore"},
                        {value:"qatar",label:"Qatar"},{value:"international-waters",label:"International Waters (Sea-based)"},
                        {value:"others",label:"Others"},
                      ]} value={fd.country} onChange={e => setFormData(p => ({ ...p, country: e.target.value }))} required />
                    </FormField>
                    <FormField label="Occupation / Position">
                      <TextInput placeholder="e.g., Domestic Helper, Nurse, Seaman" value={fd.occupation} onChange={e => setFormData(p => ({ ...p, occupation: e.target.value }))} />
                    </FormField>
                    <FormField label="Recruitment Agency">
                      <TextInput placeholder="POEA-licensed agency name" value={fd.agency} onChange={e => setFormData(p => ({ ...p, agency: e.target.value }))} />
                    </FormField>
                    <div />
                    <FormField label="Contract Start Date"><DateInput value={fd.contractStartDate} onChange={e => setFormData(p => ({ ...p, contractStartDate: e.target.value }))} /></FormField>
                    <FormField label="Contract End Date"><DateInput value={fd.contractEndDate} onChange={e => setFormData(p => ({ ...p, contractEndDate: e.target.value }))} /></FormField>
                  </div>
                </div>
              </section>

              {/* OWWA Membership */}
              <section className="bg-orange-50 p-5 rounded-xl border-l-4 border-l-orange-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-orange-100 rounded-lg flex items-center justify-center"><Briefcase className="size-4 text-orange-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">OWWA Membership</p><p className="text-xs text-gray-500">Overseas Workers Welfare Administration</p></div>
                </div>
                <FormField label="OWWA Membership Status" required helperText="Current membership state">
                  <RadioGroup name="owwaMembership" value={fd.owwaMembershipStatus}
                    onChange={v => setFormData(p => ({ ...p, owwaMembershipStatus: v }))}
                    options={[
                      { value: "active", label: "Active Member", description: "Current valid membership" },
                      { value: "expired", label: "Expired", description: "Membership needs renewal" },
                      { value: "not-member", label: "Not a Member", description: "Not yet registered" },
                    ]} />
                </FormField>
                {fd.owwaMembershipStatus === "active" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <FormField label="OWWA Membership No."><TextInput placeholder="Membership number" value={fd.owwaMembershipNo} onChange={e => setFormData(p => ({ ...p, owwaMembershipNo: e.target.value }))} /></FormField>
                    <FormField label="Validity Date"><DateInput value={fd.owwaValidityDate} onChange={e => setFormData(p => ({ ...p, owwaValidityDate: e.target.value }))} min={new Date().toISOString().split("T")[0]} /></FormField>
                  </div>
                )}
              </section>

              {/* Emergency Contact */}
              <section className="bg-green-50 p-5 rounded-xl border-l-4 border-l-green-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-green-100 rounded-lg flex items-center justify-center"><User className="size-4 text-green-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Emergency Contact</p><p className="text-xs text-gray-500">Person to contact in an emergency</p></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Contact Name"><TextInput placeholder="Full name" value={fd.emergencyContactName} onChange={e => setFormData(p => ({ ...p, emergencyContactName: e.target.value }))} /></FormField>
                  <FormField label="Relationship">
                    <SelectInput options={[{value:"spouse",label:"Spouse"},{value:"parent",label:"Parent"},{value:"sibling",label:"Sibling"},{value:"child",label:"Child"},{value:"others",label:"Others"}]} value={fd.emergencyRelationship} onChange={e => setFormData(p => ({ ...p, emergencyRelationship: e.target.value }))} />
                  </FormField>
                  <FormField label="Contact Number"><TextInput type="tel" placeholder="09XXXXXXXXX" value={fd.emergencyContactNumber} onChange={e => setFormData(p => ({ ...p, emergencyContactNumber: e.target.value }))} /></FormField>
                </div>
              </section>

            </div>

            {/* Footer */}
            <div className="border-t border-gray-100 bg-gray-50 px-7 py-4 flex-shrink-0">
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={closeForm}
                  className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="button" onClick={handleSubmit}
                  className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm flex items-center gap-2">
                  <Check className="size-4" />
                  {editId ? "Update Profile" : "Save Profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
