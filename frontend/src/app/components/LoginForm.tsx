import { useState } from "react";
import { toast } from "sonner";
import {
  Eye, EyeOff, ChevronDown, X, Mail, Phone, MessageCircle,
  Shield, AlertCircle, Loader2,
} from "lucide-react";
import { login } from "../../api/clientApi";

interface LoginFormProps {
  onLogin: (role: string) => void;
}

// ── small reusable field wrapper ──────────────────────────────────────────────
function Field({
  label, error, children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-600" role="alert">
          <AlertCircle className="size-3.5 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

// ── shared input class ────────────────────────────────────────────────────────
const inputCls = (hasError?: boolean) =>
  `w-full h-11 px-4 text-sm text-gray-900 bg-white border-2 rounded-xl
   placeholder:text-gray-400 outline-none transition-all
   focus:ring-2 focus:ring-blue-500/20
   ${hasError
     ? "border-red-400 focus:border-red-500"
     : "border-gray-200 hover:border-gray-300 focus:border-blue-500"}`;

export function LoginForm({ onLogin }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole]                 = useState("Administrator");
  const [username, setUsername]         = useState("");
  const [password, setPassword]         = useState("");
  const [isLoading, setIsLoading]       = useState(false);
  const [errors, setErrors]             = useState<{ username?: string; password?: string }>({});

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showHelpModal, setShowHelpModal]     = useState(false);
  const [resetEmail, setResetEmail]           = useState("");
  const [isResetting, setIsResetting]         = useState(false);

  const roles = [
    { value: "Administrator", label: "Administrator" },
    { value: "Supervisor",    label: "Supervisor"    },
    { value: "Staff",         label: "Staff"         },
  ];

  // ── validation ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e: typeof errors = {};
    if (!username.trim())    e.username = "Username is required";
    if (!password)           e.password = "Password is required";
    else if (password.length < 6) e.password = "Minimum 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    try {
      const response = await login({ username, password });
      const { access, refresh, user } = response.data;

      const actualRole: string = user.is_superuser
        ? "Administrator"
        : user.is_staff
        ? "Supervisor"
        : "Staff";

      if (role !== actualRole) {
        toast.error("Incorrect role selected", {
          description: `This account belongs to the "${actualRole}" role.`,
        });
        setIsLoading(false);
        return;
      }

      localStorage.setItem("access", access);
      localStorage.setItem("refresh", refresh);
      toast.success(`Welcome back, ${user.username}!`);
      onLogin(actualRole);
    } catch (err: any) {
      toast.error("Login failed", {
        description: err?.response?.data?.detail || "Check your credentials and try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ── forgot password ──────────────────────────────────────────────────────────
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) { toast.error("Email is required"); return; }
    setIsResetting(true);
    await new Promise(r => setTimeout(r, 1500));
    toast.success("Reset link sent!", { description: "Check your inbox." });
    setShowForgotModal(false);
    setResetEmail("");
    setIsResetting(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 p-4">

      {/* ── Card ─────────────────────────────────────────────────────────────── */}
      <div className="w-full max-w-[420px]">

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">

          {/* Blue accent strip */}
          <div className="h-1 bg-gradient-to-r from-blue-500 via-blue-600 to-blue-700" />

          <div className="px-8 py-8">
            {/* Title inside card */}
            <div className="text-center mb-7">
              <h1 className="text-xl font-bold text-gray-900">MSWD-PMS</h1>
              <p className="text-sm text-gray-500 mt-1">Municipal Social Welfare & Development</p>
            </div>

            <h2 className="text-base font-semibold text-gray-800 mb-1">Sign in to your account</h2>
            <p className="text-sm text-gray-500 mb-6">Select your role and enter your credentials</p>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>

              {/* Role */}
              <Field label="Login As">
                <div className="relative">
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    className={`${inputCls()} pr-10 appearance-none cursor-pointer font-medium`}
                  >
                    {roles.map(r => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
                </div>
              </Field>

              {/* Username */}
              <Field label="Username" error={errors.username}>
                <input
                  type="text"
                  value={username}
                  onChange={e => { setUsername(e.target.value); setErrors(p => ({ ...p, username: undefined })); }}
                  placeholder="Enter your username"
                  autoComplete="username"
                  className={inputCls(!!errors.username)}
                />
              </Field>

              {/* Password */}
              <Field label="Password" error={errors.password}>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: undefined })); }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className={`${inputCls(!!errors.password)} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>

              {/* Forgot password link */}
              <div className="flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading
                  ? <><Loader2 className="size-4 animate-spin" /> Signing in…</>
                  : "Sign In"}
              </button>
            </form>

            {/* Help link */}
            <p className="text-center text-sm text-gray-500 mt-6">
              Having trouble?{" "}
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="text-blue-600 hover:text-blue-700 font-medium hover:underline transition-colors"
              >
                Get help
              </button>
            </p>
          </div>
        </div>

        {/* Footer badge */}
        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-gray-400">
          <Shield className="size-3.5" />
          <span>Secure Government System · MSWD</span>
        </div>
      </div>

      {/* ── Forgot Password Modal ──────────────────────────────────────────────── */}
      {showForgotModal && (
        <Modal title="Reset Password" onClose={() => { setShowForgotModal(false); setResetEmail(""); }}>
          <p className="text-sm text-gray-600 mb-5">
            Enter your registered email address and we'll send you a password reset link.
          </p>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Field label="Email Address">
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                <input
                  type="email"
                  value={resetEmail}
                  onChange={e => setResetEmail(e.target.value)}
                  placeholder="your.email@mswd.gov.ph"
                  className={`${inputCls()} pl-10`}
                />
              </div>
            </Field>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => { setShowForgotModal(false); setResetEmail(""); }}
                className="flex-1 h-11 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isResetting}
                className="flex-1 h-11 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isResetting
                  ? <><Loader2 className="size-4 animate-spin" /> Sending…</>
                  : "Send Reset Link"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Get Help Modal ─────────────────────────────────────────────────────── */}
      {showHelpModal && (
        <Modal title="Need Help?" onClose={() => setShowHelpModal(false)}>
          <p className="text-sm text-gray-600 mb-5">
            Contact our support team through any of the following channels:
          </p>
          <div className="space-y-3">
            <HelpCard
              icon={<Mail className="size-5 text-blue-600" />}
              bg="bg-blue-50"
              title="Email Support"
              detail="support@mswd.gov.ph"
              sub="Response within 24 hours"
            />
            <HelpCard
              icon={<Phone className="size-5 text-green-600" />}
              bg="bg-green-50"
              title="Phone Support"
              detail="(02) 1234-5678"
              sub="Mon–Fri, 8:00 AM – 5:00 PM"
            />
            <HelpCard
              icon={<MessageCircle className="size-5 text-violet-600" />}
              bg="bg-violet-50"
              title="IT Help Desk"
              detail="Local 2050 / 2051"
              sub="For technical issues"
            />
          </div>
          <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
            <span className="font-semibold">Note:</span> Please have your employee ID ready. Password resets require identity verification.
          </div>
          <button
            type="button"
            onClick={() => setShowHelpModal(false)}
            className="w-full mt-5 h-11 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </Modal>
      )}
    </div>
  );
}

// ── Modal wrapper ─────────────────────────────────────────────────────────────
function Modal({
  title, onClose, children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-[440px] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

// ── Help card row ─────────────────────────────────────────────────────────────
function HelpCard({
  icon, bg, title, detail, sub,
}: {
  icon: React.ReactNode;
  bg: string;
  title: string;
  detail: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-gray-200 bg-white transition-colors">
      <div className={`size-10 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-sm text-gray-700">{detail}</p>
        <p className="text-xs text-gray-500">{sub}</p>
      </div>
    </div>
  );
}
