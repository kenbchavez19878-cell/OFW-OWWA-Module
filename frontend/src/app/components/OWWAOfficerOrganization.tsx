import { useState, useEffect } from "react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  Search, Edit, Plus, X, Eye,
  Shield, MapPin, Phone, Mail, User,
  Check, AlertCircle, Briefcase, ChevronDown, FileText,
} from "lucide-react";
import { FormField, TextInput, SelectInput, TextArea, DateInput } from "./AssistanceFormComponents";
import { toast } from "sonner";
import { ClientSearchWidget } from "./ClientSearchWidget";
import { getOfficerProfiles, addOfficerProfile, updateOfficerProfile } from "../../api/clientApi";

// ── Types ─────────────────────────────────────────────────────────────────────
interface OWWAOfficer {
  id: string;
  name: string;
  role: string;
  assignedArea: string;
  email: string;
  phone: string;
  status: string;
  statusColor: string;
  specialty?: string;
  startDate?: string;
  officeAddress?: string;
  office_address?: string;
}

const EMPTY_FORM = {
  firstName: "", lastName: "", email: "", officePhone: "", mobilePhone: "",
  role: "", specialty: "", assignedRegion: "", assignedProvince: "",
  assignedCity: "", officeAddress: "", startDate: "", employmentStatus: "", notes: "",
};

// ── Label maps ────────────────────────────────────────────────────────────────
const ROLE_LABEL: Record<string, string> = {
  "regional-director": "Regional Director", "welfare-officer": "Welfare Officer",
  "case-officer": "Case Officer", "admin-staff": "Admin Staff", "legal-officer": "Legal Officer",
};
const SPECIALTY_LABEL: Record<string, string> = {
  // Values must match SPECIALTY_CHOICES keys in the Django model exactly
  repatriation: "Repatriation", legal: "Legal Assistance",
  crisis: "Crisis Response", medical: "Medical Assistance",
  admin: "Administration", documentation: "Documentation",
};
const REGION_LABEL: Record<string, string> = {
  ncr: "NCR (Metro Manila)", "region-1": "Region I (Ilocos)", "region-3": "Region III (Central Luzon)",
  "region-4a": "Region IV-A (CALABARZON)", "region-5": "Region V (Bicol)",
  "region-7": "Region VII (Central Visayas)", "region-11": "Region XI (Davao)",
};
const STATUS_LABEL: Record<string, string> = {
  permanent: "Permanent", contractual: "Contractual", probationary: "Probationary",
};
const toLabel = (s: string) => s.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

// ── Component ─────────────────────────────────────────────────────────────────
export function OWWAOfficerOrganization() {
  const [officers, setOfficers]       = useState<OWWAOfficer[]>([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [isSaving, setIsSaving]       = useState(false);
  const [loadError, setLoadError]     = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter]   = useState("all");

  // Modal state — inline, not nested component
  const [viewOfficer, setViewOfficer]     = useState<OWWAOfficer | null>(null);
  const [showForm, setShowForm]           = useState(false);
  const [editId, setEditId]               = useState<string | null>(null);
  const [formData, setFormData]           = useState({ ...EMPTY_FORM });

  // ── Load ────────────────────────────────────────────────────────────────
  const loadOfficers = async () => {
    setIsLoading(true); setLoadError("");
    try {
      const records = await getOfficerProfiles();
      setOfficers(records.map(r => ({
        id: r.id, name: r.name, role: r.role, assignedArea: r.assignedArea,
        email: r.email, phone: r.mobile_phone || r.office_phone || "—",
        status: r.status, statusColor: r.statusColor,
        specialty: r.specialty || undefined, startDate: r.startDate || undefined,
        officeAddress: r.office_address || undefined,
      })));
    } catch { setLoadError("Unable to load officer profiles."); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { loadOfficers(); }, []);

  // ── Filters ─────────────────────────────────────────────────────────────
  const filtered = officers.filter(o => {
    const q = searchQuery.toLowerCase();
    return (
      (o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q) || o.email.toLowerCase().includes(q)) &&
      (roleFilter === "all" || o.role.toLowerCase().includes(roleFilter.toLowerCase()))
    );
  });

  // ── Handlers ────────────────────────────────────────────────────────────
  const openAdd = () => { setFormData({ ...EMPTY_FORM }); setEditId(null); setShowForm(true); };
  const openEdit = (o: OWWAOfficer) => {
    const getRegionKey = (area: string) => {
      const first = area.split(",")[0].toLowerCase().trim();
      return Object.entries(REGION_LABEL).find(([, v]) => v.toLowerCase() === first)?.[0] || "";
    };
    const parts = o.assignedArea.split(",").map(p => p.trim());
    const reverseSpec = Object.fromEntries(Object.entries(SPECIALTY_LABEL).map(([k, v]) => [v.toLowerCase(), k]));
    const reverseRole = Object.fromEntries(Object.entries(ROLE_LABEL).map(([k, v]) => [v.toLowerCase(), k]));
    const [fName, ...lNameArr] = o.name.split(" ");
    const lName = lNameArr.join(" ");
    setFormData({
      firstName: fName || "", lastName: lName || "", email: o.email, mobilePhone: o.phone, officePhone: "",
      role: reverseRole[o.role.toLowerCase()] || "",
      specialty: reverseSpec[o.specialty?.toLowerCase() || ""] || "",
      assignedRegion: getRegionKey(o.assignedArea),
      assignedProvince: parts[1] || "", assignedCity: parts[2] || "",
      officeAddress: o.officeAddress || o.office_address || "",
      startDate: "", employmentStatus: o.status?.toLowerCase() || "", notes: "",
    });
    setEditId(o.id);
    setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditId(null); };

  const fd = formData;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fd.firstName.trim())      { toast.error("First name is required"); return; }
    if (!fd.lastName.trim())       { toast.error("Last name is required"); return; }
    if (!fd.email.trim())          { toast.error("Email is required"); return; }
    if (!fd.role)                  { toast.error("Role is required"); return; }
    if (!fd.assignedRegion)        { toast.error("Assigned region is required"); return; }
    if (!fd.startDate && !editId)  { toast.error("Start date is required"); return; }
    if (!fd.employmentStatus)      { toast.error("Employment status is required"); return; }
    if (!fd.officeAddress.trim())  { toast.error("Office address is required"); return; }

    const emailPrefix = fd.email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
    const payload: Record<string, any> = {
      client_id:              editId || `${emailPrefix}-${Date.now().toString(36)}`,
      first_name:             fd.firstName.trim(),
      last_name:              fd.lastName.trim(),
      role_position:          ROLE_LABEL[fd.role] || toLabel(fd.role),
      specialty_focus_area:   fd.specialty ? (SPECIALTY_LABEL[fd.specialty] || toLabel(fd.specialty)) : "",
      assigned_region:        fd.assignedRegion,
      assigned_province:      fd.assignedProvince.trim(),
      assigned_city:          fd.assignedCity.trim(),
      start_date:             fd.startDate || undefined,
      employment_status:      STATUS_LABEL[fd.employmentStatus] || fd.employmentStatus,
      office_address:         fd.officeAddress.trim(),
      additional_information: fd.notes || "",
      email:                  fd.email.trim(),
      office_phone:           fd.officePhone || "",
      mobile_phone:           fd.mobilePhone || "",
    };

    setIsSaving(true);
    try {
      if (editId) { await updateOfficerProfile(editId, payload); }
      else        { await addOfficerProfile(payload); }
      toast.success(editId ? "Officer updated!" : "Officer added!");
      closeForm();
      loadOfficers();
    } catch (err: any) {
      toast.error("Save failed: " + (err?.response?.data ? JSON.stringify(err.response.data) : err.message));
    } finally { setIsSaving(false); }
  };

  // ── Status badge ─────────────────────────────────────────────────────────
  const StatusBadge = ({ s, cls }: { s: string; cls: string }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>{s}</span>
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-[1400px] mx-auto px-5 py-5 space-y-4">

        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name, ID, or email…"
                className="w-full pl-10 pr-4 h-10 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                  className="h-10 pl-3 pr-8 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all">
                  <option value="all">All Roles</option>
                  <option value="Welfare">Welfare Officer</option>
                  <option value="Case">Case Officer</option>
                  <option value="Director">Regional Director</option>
                  <option value="Admin">Admin Staff</option>
                  <option value="Legal">Legal Officer</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
              </div>
              <button onClick={openAdd}
                className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-2">
                <Plus className="size-4" /> Add New Officer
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
                  {["Officer Details", "Role / Specialty", "Assigned Area", "Contact Info", "Status", ""].map(h => (
                    <th key={h} className={`px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === "" ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {isLoading ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <div className="size-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Loading officer profiles…</p>
                  </td></tr>
                ) : loadError ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <AlertCircle className="size-10 text-amber-400 mx-auto mb-2" />
                    <p className="text-sm text-amber-600">{loadError}</p>
                    <button onClick={loadOfficers} className="mt-2 text-sm text-blue-600 hover:underline">Retry</button>
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <AlertCircle className="size-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-500">No officers found</p>
                  </td></tr>
                ) : filtered.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9 border border-gray-100">
                          <AvatarFallback className="bg-green-100 text-green-700 text-xs font-bold">
                            {o.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{o.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{o.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-900">{o.role}</p>
                      <p className="text-xs text-gray-500">{o.specialty || "—"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-gray-400 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{o.assignedArea}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Mail className="size-3.5 text-gray-400" />
                          <p className="text-xs text-gray-700">{o.email}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="size-3.5 text-gray-400" />
                          <p className="text-xs text-gray-700">{o.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge s={o.status} cls={o.statusColor} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setViewOfficer(o)} className="size-8 flex items-center justify-center rounded-lg hover:bg-blue-50 transition-colors">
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
          {!isLoading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of <span className="font-semibold text-gray-700">{officers.length}</span> officers</p>
            </div>
          )}
        </div>

      </div>

      {/* ── View Officer Modal — inline ───────────────────────────────── */}
      {viewOfficer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setViewOfficer(null)}>
          <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border border-gray-100" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 text-white relative">
              <button onClick={() => setViewOfficer(null)} className="absolute top-4 right-4 size-8 flex items-center justify-center rounded-xl text-white/70 hover:text-white hover:bg-white/20 transition-colors">
                <X className="size-4" />
              </button>
              <div className="flex items-start gap-4">
                <Avatar className="size-16 border-4 border-white/30">
                  <AvatarFallback className="bg-white/20 text-white text-xl font-bold">
                    {viewOfficer.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-xl font-bold">{viewOfficer.name}</h2>
                  <p className="text-blue-200 text-sm font-mono">{viewOfficer.id}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/20 text-white border border-white/30">
                      <Shield className="size-3" /> {viewOfficer.role}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/20 text-white border border-white/30">
                      <MapPin className="size-3" /> {viewOfficer.assignedArea}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {/* Body */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <section>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">Personal Information</h3>
                <dl className="space-y-2">
                  {[["Email", viewOfficer.email], ["Phone", viewOfficer.phone]].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-5 mb-3">Position</h3>
                <dl className="space-y-2">
                  {[
                    ["Role", viewOfficer.role],
                    ["Specialty", viewOfficer.specialty || "—"],
                    ["Start Date", viewOfficer.startDate || "—"],
                    ["Status", viewOfficer.status],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-sm">
                      <dt className="text-gray-500">{l}</dt>
                      <dd className="text-gray-900 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">Assignment</h3>
                <dl className="space-y-2">
                  <div className="text-sm"><dt className="text-gray-500 mb-0.5">Assigned Area</dt><dd className="text-gray-900">{viewOfficer.assignedArea}</dd></div>
                </dl>
                {(viewOfficer.officeAddress || viewOfficer.office_address) && (
                  <>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-5 mb-3">Office Address</h3>
                    <p className="text-sm text-gray-900">{viewOfficer.officeAddress || viewOfficer.office_address}</p>
                  </>
                )}
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-5 mb-3">Key Responsibilities</h3>
                <ul className="space-y-1.5 text-sm text-gray-700">
                  {["OFW case management and assistance", "Processing welfare assistance requests", "Coordination with partner agencies", "Documentation and reporting"].map(r => (
                    <li key={r} className="flex items-start gap-2">
                      <Check className="size-3.5 text-green-600 mt-0.5 flex-shrink-0" />{r}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <div className="px-6 pb-6 flex justify-end gap-3">
              <button onClick={() => { setViewOfficer(null); openEdit(viewOfficer); }}
                className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-2">
                <Edit className="size-4" /> Edit
              </button>
              <button onClick={() => setViewOfficer(null)}
                className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Form Modal — inline ───────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={closeForm}>
          <div className="bg-white max-w-3xl w-full max-h-[92vh] overflow-hidden rounded-2xl shadow-2xl border border-gray-100 flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 flex-shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-900">{editId ? "Edit OWWA Officer" : "Add New OWWA Officer"}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{editId ? "Update officer information" : "Register a new OWWA officer"}</p>
              </div>
              <button onClick={closeForm} className="size-8 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                <X className="size-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-7 py-6 space-y-5">

              {/* Client search */}
              <div className="bg-blue-50 border-l-4 border-l-blue-500 rounded-xl p-4">
                <ClientSearchWidget />
              </div>

              {/* Personal Information */}
              <section className="bg-purple-50 p-5 rounded-xl border-l-4 border-l-purple-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-purple-100 rounded-lg flex items-center justify-center"><User className="size-4 text-purple-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Personal Information</p><p className="text-xs text-gray-500">Officer contact details</p></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="First Name" required>
                    <TextInput placeholder="Juan" value={fd.firstName} onChange={e => setFormData(p => ({ ...p, firstName: e.target.value }))} required />
                  </FormField>
                  <FormField label="Last Name" required>
                    <TextInput placeholder="Dela Cruz" value={fd.lastName} onChange={e => setFormData(p => ({ ...p, lastName: e.target.value }))} required />
                  </FormField>
                  <FormField label="Email Address" required>
                    <TextInput type="email" placeholder="officer@owwa.gov.ph" value={fd.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} required />
                  </FormField>
                  <FormField label="Mobile Phone">
                    <TextInput type="tel" placeholder="09XX XXX XXXX" value={fd.mobilePhone} onChange={e => setFormData(p => ({ ...p, mobilePhone: e.target.value }))} />
                  </FormField>
                  <FormField label="Office Phone">
                    <TextInput type="tel" placeholder="(02) XXX XXXX" value={fd.officePhone} onChange={e => setFormData(p => ({ ...p, officePhone: e.target.value }))} />
                  </FormField>
                </div>
              </section>

              {/* Position Details */}
              <section className="bg-purple-50 p-5 rounded-xl border-l-4 border-l-purple-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-purple-100 rounded-lg flex items-center justify-center"><Briefcase className="size-4 text-purple-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Position Details</p><p className="text-xs text-gray-500">Role and assignment information</p></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Role / Position" required>
                    <SelectInput options={[
                      {value:"regional-director",label:"Regional Director"},{value:"welfare-officer",label:"Welfare Officer"},
                      {value:"case-officer",label:"Case Officer"},{value:"admin-staff",label:"Admin Staff"},
                      {value:"legal-officer",label:"Legal Officer"},
                    ]} value={fd.role} onChange={e => setFormData(p => ({ ...p, role: e.target.value }))} required />
                  </FormField>
                  <FormField label="Specialty / Focus Area">
                    <SelectInput options={[
                      {value:"repatriation",label:"Repatriation Services"},{value:"legal",label:"Legal Assistance"},
                      {value:"crisis",label:"Crisis Response"},{value:"medical",label:"Medical Assistance"},
                      {value:"admin",label:"Administration"},{value:"documentation",label:"Documentation"},
                    ]} value={fd.specialty} onChange={e => setFormData(p => ({ ...p, specialty: e.target.value }))} />
                  </FormField>
                  <FormField label="Assigned Region" required>
                    <SelectInput options={[
                      {value:"ncr",label:"NCR (Metro Manila)"},{value:"region-1",label:"Region I (Ilocos)"},
                      {value:"region-3",label:"Region III (Central Luzon)"},{value:"region-4a",label:"Region IV-A (CALABARZON)"},
                      {value:"region-5",label:"Region V (Bicol)"},{value:"region-7",label:"Region VII (Central Visayas)"},
                      {value:"region-11",label:"Region XI (Davao)"},
                    ]} value={fd.assignedRegion} onChange={e => setFormData(p => ({ ...p, assignedRegion: e.target.value }))} required />
                  </FormField>
                  <FormField label="Assigned Province">
                    <TextInput placeholder="Province name" value={fd.assignedProvince} onChange={e => setFormData(p => ({ ...p, assignedProvince: e.target.value }))} />
                  </FormField>
                  <FormField label="Assigned City / Municipality">
                    <TextInput placeholder="City or municipality" value={fd.assignedCity} onChange={e => setFormData(p => ({ ...p, assignedCity: e.target.value }))} />
                  </FormField>
                  <FormField label="Start Date" required={!editId}>
                    <DateInput value={fd.startDate} onChange={e => setFormData(p => ({ ...p, startDate: e.target.value }))} max={new Date().toISOString().split("T")[0]} />
                  </FormField>
                  <FormField label="Employment Status" required>
                    <SelectInput options={[
                      {value:"permanent",label:"Permanent"},{value:"contractual",label:"Contractual"},
                      {value:"probationary",label:"Probationary"},
                    ]} value={fd.employmentStatus} onChange={e => setFormData(p => ({ ...p, employmentStatus: e.target.value }))} required />
                  </FormField>
                </div>
              </section>

              {/* Office Address */}
              <section className="bg-orange-50 p-5 rounded-xl border-l-4 border-l-orange-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-orange-100 rounded-lg flex items-center justify-center"><MapPin className="size-4 text-orange-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Office Address</p><p className="text-xs text-gray-500">Complete office location</p></div>
                </div>
                <FormField label="Office Address" required>
                  <TextArea placeholder="Complete office address…" value={fd.officeAddress} onChange={e => setFormData(p => ({ ...p, officeAddress: e.target.value }))} required />
                </FormField>
              </section>

              {/* Notes */}
              <section className="bg-gray-50 p-5 rounded-xl border-l-4 border-l-gray-400">
                <div className="flex items-center gap-3 mb-4">
                  <div className="size-9 bg-gray-100 rounded-lg flex items-center justify-center"><FileText className="size-4 text-gray-600" /></div>
                  <div><p className="text-sm font-semibold text-gray-900">Additional Information</p><p className="text-xs text-gray-500">Any additional notes or remarks</p></div>
                </div>
                <FormField label="Notes / Remarks">
                  <TextArea placeholder="Any additional information…" value={fd.notes} onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))} />
                </FormField>
              </section>

            </form>

            {/* Footer */}
            <div className="border-t border-gray-100 bg-gray-50 px-7 py-4 flex-shrink-0">
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={closeForm}
                  className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="button" onClick={handleSubmit} disabled={isSaving}
                  className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-60">
                  <Check className="size-4" />
                  {isSaving ? "Saving…" : editId ? "Update Officer" : "Add Officer"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
