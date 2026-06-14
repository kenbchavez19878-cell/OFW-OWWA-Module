import { useState, useEffect } from "react";
import {
  User, Lock, Bell, Globe, Shield, Database, Moon, Sun, Monitor,
  Camera, Mail, Phone, Briefcase, MapPin, Key, AlertTriangle,
  CheckCircle2, Download, FileText, Trash2, Eye, EyeOff
} from "lucide-react";
import { toast } from "sonner";
import {
  getSettings,
  upsertSettings,
  updateSettingsProfile,
  updateSettingsSecurity,
  changeSettingsPassword,
  updateSettingsNotifications,
  updateSettingsPreferences,
  updateSettingsPrivacy,
  getSettingsPasswordHistory,
  type SettingsProfileData,
  type SettingsSecurityData,
  type SettingsPasswordData,
  type SettingsNotificationsData,
  type SettingsPreferencesData,
  type SettingsPrivacyData,
} from "../../api/clientApi";

interface ProfileData {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  address: string;
  bio: string;
}

interface SecurityData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  twoFactorEnabled: boolean;
  sessionTimeout: string;
}

interface NotificationSettings {
  email: boolean;
  push: boolean;
  sms: boolean;
  newClients: boolean;
  programUpdates: boolean;
  systemMaintenance: boolean;
  emergencyRequests: boolean;
  weeklyReports: boolean;
  monthlyReports: boolean;
}

interface PreferencesData {
  theme: "light" | "dark" | "system";
  language: string;
  timezone: string;
  dateFormat: string;
  itemsPerPage: number;
  defaultDashboard: string;
}

interface PrivacyData {
  allowAnalytics: boolean;
  shareForResearch: boolean;
  enableSessionLogging: boolean;
  dataRetention: string;
  showActivityStatus: boolean;
}

export function Settings() {
  const [activeTab, setActiveTab] = useState("profile");
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  });

  // Profile State
  const [profileData, setProfileData] = useState<ProfileData>({
    fullName: "Administrator",
    email: "admin@mswd.gov.ph",
    phone: "+63 912 345 6789",
    department: "Municipal Social Welfare and Development",
    position: "System Administrator",
    address: "MSWD Office, Municipal Hall, Main Street",
    bio: "Dedicated to serving the community through efficient social welfare programs."
  });

  // Security State
  const [securityData, setSecurityData] = useState<SecurityData>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    twoFactorEnabled: false,
    sessionTimeout: "30"
  });

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationSettings>({
    email: true,
    push: true,
    sms: false,
    newClients: true,
    programUpdates: true,
    systemMaintenance: false,
    emergencyRequests: true,
    weeklyReports: true,
    monthlyReports: false
  });

  // Preferences State
  const [preferences, setPreferences] = useState<PreferencesData>({
    theme: "light",
    language: "en",
    timezone: "Asia/Manila",
    dateFormat: "MM/DD/YYYY",
    itemsPerPage: 25,
    defaultDashboard: "overview"
  });

  // Privacy State
  const [privacy, setPrivacy] = useState<PrivacyData>({
    allowAnalytics: true,
    shareForResearch: false,
    enableSessionLogging: true,
    dataRetention: "2-years",
    showActivityStatus: true
  });

  // ─── Loading / error ────────────────────────────────────────────────────
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // ─── Fetch settings from backend on mount ────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await getSettings();
        const b = data;

        setProfileData({
          fullName:  b.full_name       ?? "Administrator",
          email:     b.email             || "admin@mswd.gov.ph",
          phone:     b.phone             || "+63 912 345 6789",
          department:b.department        || "Municipal Social Welfare and Development",
          position:  b.position          || "System Administrator",
          address:   b.address           || "MSWD Office, Municipal Hall, Main Street",
          bio:       b.bio               || "",
        });

        setSecurityData({
          currentPassword: "",
          newPassword:     "",
          confirmPassword: "",
          twoFactorEnabled:b.two_factor_enabled  || false,
          sessionTimeout:  b.session_timeout     || "30",
        });

        setNotifications({
          email:             b.email_notifications   ?? true,
          push:              b.push_notifications    ?? true,
          sms:               b.sms_notifications     ?? false,
          newClients:        b.new_clients           ?? true,
          programUpdates:    b.program_updates       ?? true,
          systemMaintenance: b.system_maintenance    ?? false,
          emergencyRequests: b.emergency_requests    ?? true,
          weeklyReports:     b.weekly_reports        ?? true,
          monthlyReports:    b.monthly_reports       ?? false,
        });

        setPreferences({
          theme:         (b.theme             as PreferencesData["theme"]) || "light",
          language:      b.language           || "en",
          timezone:      b.timezone           || "Asia/Manila",
          dateFormat:    b.date_format        || "MM/DD/YYYY",
          itemsPerPage:  b.items_per_page     ?? 25,
          defaultDashboard: b.default_dashboard || "overview",
        });

        setPrivacy({
          allowAnalytics:        b.allow_analytics        ?? true,
          shareForResearch:      b.share_for_research     ?? false,
          enableSessionLogging:  b.enable_session_logging  ?? true,
          dataRetention:         b.data_retention         || "2-years",
          showActivityStatus:    b.show_activity_status   ?? true,
        });

        setLoadError(null);
      } catch (err: any) {
        console.error("Failed to load settings:", err);
        // Non-fatal – show defaults but surface a toast
        toast.info("Settings loaded from defaults", {
          description: err?.response?.data?.detail || "Backend unavailable; using local defaults.",
        });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const tabs = [
    { id: "profile", label: "Profile Settings", icon: User },
    { id: "security", label: "Security", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "preferences", label: "Preferences", icon: Globe },
    { id: "privacy", label: "Privacy & Data", icon: Shield },
  ];

  const handleProfileSave = async () => {
    if (!profileData.fullName.trim() || !profileData.email.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }
    setIsSaving(true);
    try {
      await updateSettingsProfile({
        full_name:  profileData.fullName,
        email:      profileData.email,
        phone:      profileData.phone,
        department: profileData.department,
        position:   profileData.position,
        address:    profileData.address,
        bio:        profileData.bio,
      });
      toast.success("Profile updated successfully!");
    } catch (err: any) {
      toast.error("Failed to save profile", {
        description: err?.response?.data?.detail || err.message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSecuritySave = async () => {
    if (securityData.newPassword && securityData.newPassword !== securityData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (securityData.newPassword && securityData.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }

    setIsSaving(true);
    try {
      if (securityData.newPassword) {
        await changeSettingsPassword({
          current_password: securityData.currentPassword,
          new_password:     securityData.newPassword,
        });
        toast.success("Password changed successfully!");
        setSecurityData(s => ({ ...s, currentPassword: "", newPassword: "", confirmPassword: "" }));
      } else {
        await updateSettingsSecurity({
          two_factor_enabled: securityData.twoFactorEnabled,
          session_timeout:    securityData.sessionTimeout,
        });
        toast.success("Security settings updated successfully!");
      }
    } catch (err: any) {
      toast.error("Failed to save security settings", {
        description: err?.response?.data?.detail || err.message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNotificationsSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingsNotifications({
        email_notifications:   notifications.email,
        push_notifications:    notifications.push,
        sms_notifications:     notifications.sms,
        new_clients:           notifications.newClients,
        program_updates:       notifications.programUpdates,
        system_maintenance:    notifications.systemMaintenance,
        emergency_requests:    notifications.emergencyRequests,
        weekly_reports:        notifications.weeklyReports,
        monthly_reports:       notifications.monthlyReports,
      });
      toast.success("Notification preferences saved!");
    } catch (err: any) {
      toast.error("Failed to save notification preferences", {
        description: err?.response?.data?.detail || err.message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreferencesSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingsPreferences({
        theme:          preferences.theme,
        language:       preferences.language,
        timezone:       preferences.timezone,
        date_format:    preferences.dateFormat,
        items_per_page: preferences.itemsPerPage,
        default_dashboard: preferences.defaultDashboard,
      });
      toast.success("Preferences updated successfully!");
    } catch (err: any) {
      toast.error("Failed to save preferences", {
        description: err?.response?.data?.detail || err.message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrivacySave = async () => {
    setIsSaving(true);
    try {
      await updateSettingsPrivacy({
        allow_analytics:        privacy.allowAnalytics,
        share_for_research:     privacy.shareForResearch,
        enable_session_logging: privacy.enableSessionLogging,
        data_retention:         privacy.dataRetention,
        show_activity_status:   privacy.showActivityStatus,
      });
      toast.success("Privacy settings saved!");
    } catch (err: any) {
      toast.error("Failed to save privacy settings", {
        description: err?.response?.data?.detail || err.message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadData = async () => {
    toast.info("Preparing your data for download…");
    try {
      const { data } = await getSettings();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `mswd-settings-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Download started!");
    } catch (err: any) {
      toast.error("Failed to export data", {
        description: err?.response?.data?.detail || err.message,
      });
    }
  };

  const handleViewActivityLog = async () => {
    try {
      await getSettingsPasswordHistory();
      toast.info("Your settings are being saved to your profile (password history logged on the server).");
    } catch (err: any) {
      toast.error("Could not load activity log", {
        description: err?.response?.data?.detail || err.message,
      });
    }
  };

  const handleDeleteAccount = () => {
    if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      toast.error("Account deletion requested. Please contact your system administrator.");
    }
  };

   return (
     <>
       {isLoading && (
         <div className="flex items-center justify-center h-full bg-gray-50">
           <div className="space-y-3 text-center">
             <div className="size-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
             <p className="text-sm text-gray-500">Loading settings…</p>
           </div>
         </div>
       )}
       {!isLoading && (
         <div className="h-full overflow-y-auto bg-gray-50">
           <div className="max-w-[960px] mx-auto px-6 sm:px-8 py-8">
             {/* Page heading */}
             <div className="mb-6">
               <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
               <p className="text-sm text-gray-500 mt-1">Manage your account preferences and security.</p>
             </div>

        {/* Settings Content */}
        <div className="space-y-6">
          {/* Horizontal Tabs Navigation */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1 flex flex-wrap gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all text-sm font-medium whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <Icon className="size-4 flex-shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Content Area */}
          <div className="flex-1">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-7">
                {/* Profile Settings */}
                {activeTab === "profile" && (
                  <div className="space-y-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-lg font-bold text-gray-900 mb-1">Profile Information</h2>
                        <p className="text-sm text-gray-500">Update your personal information and profile details</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        <CheckCircle2 className="size-3" />
                        Verified
                      </span>
                    </div>

                    {/* Profile Picture */}
                    <div className="flex items-center gap-5 p-5 bg-blue-50 rounded-2xl border border-blue-100">
                      <div className="size-20 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-sm flex-shrink-0">
                        {profileData.fullName.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-semibold text-gray-900">{profileData.fullName}</h3>
                        <p className="text-xs text-gray-500 mb-3">{profileData.position}</p>
                        <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                          <Camera className="size-3.5" />
                          Change Photo
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Full Name */}
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                          <User className="size-4 text-gray-400" />
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={profileData.fullName}
                          onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="Enter your full name"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                          <Mail className="size-4 text-gray-400" />
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={profileData.email}
                          onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="Enter your email"
                        />
                      </div>

                      {/* Phone */}
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                          <Phone className="size-4 text-gray-400" />
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="+63 XXX XXX XXXX"
                        />
                      </div>

                      {/* Department */}
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                          <Briefcase className="size-4 text-gray-400" />
                          Department
                        </label>
                        <input
                          type="text"
                          value={profileData.department}
                          onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="Your department"
                        />
                      </div>

                      {/* Position */}
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                          <Briefcase className="size-4 text-gray-400" />
                          Position
                        </label>
                        <input
                          type="text"
                          value={profileData.position}
                          onChange={(e) => setProfileData({ ...profileData, position: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="Your position"
                        />
                      </div>

                      {/* Address */}
                      <div>
                        <label className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                          <MapPin className="size-4 text-gray-400" />
                          Office Address
                        </label>
                        <input
                          type="text"
                          value={profileData.address}
                          onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          placeholder="Office address"
                        />
                      </div>
                    </div>

                    {/* Bio */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Bio / Description</label>
                      <textarea
                        value={profileData.bio}
                        onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-3 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-all"
                        placeholder="Tell us about yourself..."
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-100 mt-2">
                      <button type="button" className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                      <button type="button" onClick={handleProfileSave} disabled={isSaving} className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm disabled:opacity-60 flex items-center gap-2">
                        {isSaving ? <><div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : "Save Changes"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Security Settings */}
                {activeTab === "security" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 mb-1">Security Settings</h2>
                      <p className="text-sm text-gray-600">Manage your password and security preferences</p>
                    </div>

                    {/* Password Change Section */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                        <Key className="size-5 text-gray-600" />
                        Change Password
                      </h3>

                      {/* Current Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
                        <div className="relative">
                          <input
                            type={showPassword.current ? "text" : "password"}
                            value={securityData.currentPassword}
                            onChange={(e) => setSecurityData({ ...securityData, currentPassword: e.target.value })}
                            className="w-full h-10 px-4 pr-12 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            placeholder="Enter current password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword({ ...showPassword, current: !showPassword.current })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPassword.current ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                          </button>
                        </div>
                      </div>

                      {/* New Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
                        <div className="relative">
                          <input
                            type={showPassword.new ? "text" : "password"}
                            value={securityData.newPassword}
                            onChange={(e) => setSecurityData({ ...securityData, newPassword: e.target.value })}
                            className="w-full h-10 px-4 pr-12 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            placeholder="Enter new password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword({ ...showPassword, new: !showPassword.new })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPassword.new ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                          </button>
                        </div>
                      </div>

                      {/* Confirm Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
                        <div className="relative">
                          <input
                            type={showPassword.confirm ? "text" : "password"}
                            value={securityData.confirmPassword}
                            onChange={(e) => setSecurityData({ ...securityData, confirmPassword: e.target.value })}
                            className="w-full h-10 px-4 pr-12 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            placeholder="Confirm new password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword({ ...showPassword, confirm: !showPassword.confirm })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPassword.confirm ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                        <AlertTriangle className="size-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-blue-900">
                          <strong>Password Requirements:</strong>
                          <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
                            <li>At least 8 characters long</li>
                            <li>Include uppercase and lowercase letters</li>
                            <li>Include at least one number</li>
                            <li>Include at least one special character</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Two-Factor Authentication */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Shield className="size-5 text-gray-600" />
                        Two-Factor Authentication
                      </h3>
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                        <div>
                          <p className="text-sm font-medium text-gray-900 mb-0.5">Enable two-factor authentication</p>
                          <p className="text-xs text-gray-500">Add an extra layer of security to your account</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer"
                            checked={securityData.twoFactorEnabled}
                            onChange={(e) => {
                              setSecurityData({ ...securityData, twoFactorEnabled: e.target.checked });
                              toast.info(e.target.checked ? "2FA will be enabled" : "2FA will be disabled");
                            }}
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    </div>

                    {/* Session Timeout */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Session Settings</h3>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Auto Logout After (minutes)</label>
                        <select
                          value={securityData.sessionTimeout}
                          onChange={(e) => setSecurityData({ ...securityData, sessionTimeout: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="15">15 minutes</option>
                          <option value="30">30 minutes</option>
                          <option value="60">1 hour</option>
                          <option value="120">2 hours</option>
                          <option value="never">Never</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-100 mt-2">
                      <button type="button" className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                      <button type="button" onClick={handleSecuritySave} disabled={isSaving} className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm disabled:opacity-60 flex items-center gap-2">
                        {isSaving ? <><div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : "Update Security Settings"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Notifications Settings */}
                {activeTab === "notifications" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 mb-1">Notification Preferences</h2>
                      <p className="text-sm text-gray-600">Choose how you want to receive notifications</p>
                    </div>

                    {/* Notification Channels */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                        <Bell className="size-5 text-gray-600" />
                        Notification Channels
                      </h3>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Mail className="size-5 text-gray-400" />
                            <div>
                              <p className="text-sm text-gray-900">Email Notifications</p>
                              <p className="text-xs text-gray-500">Receive notifications via email</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="sr-only peer"
                              checked={notifications.email}
                              onChange={(e) => setNotifications({ ...notifications, email: e.target.checked })}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Bell className="size-5 text-gray-400" />
                            <div>
                              <p className="text-sm text-gray-900">Push Notifications</p>
                              <p className="text-xs text-gray-500">Receive push notifications in browser</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="sr-only peer"
                              checked={notifications.push}
                              onChange={(e) => setNotifications({ ...notifications, push: e.target.checked })}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Phone className="size-5 text-gray-400" />
                            <div>
                              <p className="text-sm text-gray-900">SMS Notifications</p>
                              <p className="text-xs text-gray-500">Receive notifications via SMS</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="sr-only peer"
                              checked={notifications.sms}
                              onChange={(e) => setNotifications({ ...notifications, sms: e.target.checked })}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Notification Types */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Notification Types</h3>
                      <div className="space-y-3">
                        {[
                          { key: 'newClients' as const, label: 'New client registrations', desc: 'Get notified when new clients register' },
                          { key: 'programUpdates' as const, label: 'Program updates', desc: 'Updates about assistance programs' },
                          { key: 'systemMaintenance' as const, label: 'System maintenance alerts', desc: 'Scheduled maintenance notifications' },
                          { key: 'emergencyRequests' as const, label: 'Emergency assistance requests', desc: 'Urgent requests that need attention' },
                          { key: 'weeklyReports' as const, label: 'Weekly summary reports', desc: 'Receive weekly activity summaries' },
                          { key: 'monthlyReports' as const, label: 'Monthly analytics reports', desc: 'Detailed monthly performance reports' }
                        ].map(item => (
                          <label key={item.key} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                            <input 
                              type="checkbox" 
                              className="mt-1 size-5 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                              checked={notifications[item.key]}
                              onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                            />
                            <div className="flex-1">
                              <span className="text-sm font-medium text-gray-900 block">{item.label}</span>
                              <span className="text-xs text-gray-600">{item.desc}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-100 mt-2">
                      <button type="button" className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                      <button type="button" onClick={handleNotificationsSave} disabled={isSaving} className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm disabled:opacity-60 flex items-center gap-2">
                        {isSaving ? <><div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : "Save Preferences"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Preferences Settings */}
                {activeTab === "preferences" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 mb-1">Application Preferences</h2>
                      <p className="text-sm text-gray-600">Customize your application experience</p>
                    </div>

                    {/* Appearance */}
                    <div>
                      <label className="text-sm text-gray-700 mb-3 block flex items-center gap-2">
                        <Monitor className="size-4 text-gray-400" />
                        Appearance
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        <button
                          onClick={() => setPreferences({ ...preferences, theme: "light" })}
                          className={`flex flex-col items-center gap-2 p-4 border-2 rounded-lg transition-all ${
                            preferences.theme === "light"
                              ? "border-blue-600 bg-blue-50 shadow-md"
                              : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-xl"
                          }`}
                        >
                          <Sun className="size-6 text-gray-700" />
                          <span className="text-sm text-gray-900">Light</span>
                        </button>
                        <button
                          onClick={() => setPreferences({ ...preferences, theme: "dark" })}
                          className={`flex flex-col items-center gap-2 p-4 border-2 rounded-lg transition-all ${
                            preferences.theme === "dark"
                              ? "border-blue-600 bg-blue-50 shadow-md"
                              : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-xl"
                          }`}
                        >
                          <Moon className="size-6 text-gray-700" />
                          <span className="text-sm text-gray-900">Dark</span>
                        </button>
                        <button
                          onClick={() => setPreferences({ ...preferences, theme: "system" })}
                          className={`flex flex-col items-center gap-2 p-4 border-2 rounded-lg transition-all ${
                            preferences.theme === "system"
                              ? "border-blue-600 bg-blue-50 shadow-md"
                              : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-xl"
                          }`}
                        >
                          <Monitor className="size-6 text-gray-700" />
                          <span className="text-sm text-gray-900">System</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Language */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Language</label>
                        <select 
                          value={preferences.language}
                          onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="en">English</option>
                          <option value="fil">Filipino</option>
                          <option value="ceb">Cebuano</option>
                          <option value="ilo">Ilocano</option>
                        </select>
                      </div>

                      {/* Time Zone */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Time Zone</label>
                        <select 
                          value={preferences.timezone}
                          onChange={(e) => setPreferences({ ...preferences, timezone: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="Asia/Manila">Asia/Manila (GMT+8)</option>
                          <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                          <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
                        </select>
                      </div>

                      {/* Date Format */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Date Format</label>
                        <select 
                          value={preferences.dateFormat}
                          onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        </select>
                      </div>

                      {/* Items Per Page */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Items Per Page</label>
                        <select 
                          value={preferences.itemsPerPage}
                          onChange={(e) => setPreferences({ ...preferences, itemsPerPage: Number(e.target.value) })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="10">10 items</option>
                          <option value="25">25 items</option>
                          <option value="50">50 items</option>
                          <option value="100">100 items</option>
                        </select>
                      </div>

                      {/* Default Dashboard */}
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Default Dashboard View</label>
                        <select 
                          value={preferences.defaultDashboard}
                          onChange={(e) => setPreferences({ ...preferences, defaultDashboard: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
              <option value="overview">Overview Dashboard</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-100 mt-2">
                      <button type="button" className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                      <button type="button" onClick={handlePreferencesSave} disabled={isSaving} className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm disabled:opacity-60 flex items-center gap-2">
                        {isSaving ? <><div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : "Save Preferences"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Privacy & Data Settings */}
                {activeTab === "privacy" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 mb-1">Privacy & Data Management</h2>
                      <p className="text-sm text-gray-600">Control your data and privacy settings</p>
                    </div>

                    {/* Data Protection Notice */}
                    <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <Shield className="size-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-yellow-900 mb-1"><strong>Data Protection Notice</strong></p>
                        <p className="text-xs text-yellow-800">
                          Your data is protected under the Data Privacy Act of 2012 (Republic Act No. 10173). We are committed to safeguarding your personal information.
                        </p>
                      </div>
                    </div>

                    {/* Data Access */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Database className="size-5 text-gray-600" />
                        Data Access & Export
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button type="button" onClick={handleDownloadData} className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 text-left transition-colors w-full">
                          <Download className="size-5 text-blue-600 flex-shrink-0" />
                          <div className="text-left">
                            <div className="text-sm text-gray-900 mb-1">Download My Data</div>
                            <div className="text-xs text-gray-600">Export all your personal information</div>
                          </div>
                        </button>
                        <button type="button" onClick={handleViewActivityLog} className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 text-left transition-colors w-full">
                          <FileText className="size-5 text-green-600 flex-shrink-0" />
                          <div className="text-left">
                            <div className="text-sm text-gray-900 mb-1">View Activity Log</div>
                            <div className="text-xs text-gray-600">See your recent account activity</div>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Privacy Settings */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Privacy Settings</h3>
                      <div className="space-y-4">
                        <label className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="mt-1 size-5 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            checked={privacy.allowAnalytics}
                            onChange={(e) => setPrivacy({ ...privacy, allowAnalytics: e.target.checked })}
                          />
                          <div>
                            <span className="text-sm font-medium text-gray-900 block">Allow usage analytics</span>
                            <span className="text-xs text-gray-600">Help us improve by sharing anonymous usage data</span>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="mt-1 size-5 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            checked={privacy.shareForResearch}
                            onChange={(e) => setPrivacy({ ...privacy, shareForResearch: e.target.checked })}
                          />
                          <div>
                            <span className="text-sm font-medium text-gray-900 block">Share data for research purposes</span>
                            <span className="text-xs text-gray-600">Contribute to government research and policy development</span>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="mt-1 size-5 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            checked={privacy.enableSessionLogging}
                            onChange={(e) => setPrivacy({ ...privacy, enableSessionLogging: e.target.checked })}
                          />
                          <div>
                            <span className="text-sm font-medium text-gray-900 block">Enable session logging</span>
                            <span className="text-xs text-gray-600">Record session data for security and audit purposes</span>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="mt-1 size-5 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            checked={privacy.showActivityStatus}
                            onChange={(e) => setPrivacy({ ...privacy, showActivityStatus: e.target.checked })}
                          />
                          <div>
                            <span className="text-sm font-medium text-gray-900 block">Show activity status</span>
                            <span className="text-xs text-gray-600">Let others see when you're online</span>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Data Retention */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Retention</h3>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Keep my data for</label>
                        <select 
                          value={privacy.dataRetention}
                          onChange={(e) => setPrivacy({ ...privacy, dataRetention: e.target.value })}
                          className="w-full h-10 px-4 text-sm text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer transition-all"
                        >
                          <option value="1-year">1 year</option>
                          <option value="2-years">2 years</option>
                          <option value="5-years">5 years</option>
                          <option value="indefinite">Indefinitely</option>
                        </select>
                      </div>
                    </div>

                    {/* Danger Zone */}
                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-red-600 mb-4 flex items-center gap-2">
                        <AlertTriangle className="size-5" />
                        Danger Zone
                      </h3>
                      <div className="p-5 border border-red-200 rounded-2xl bg-red-50">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-medium text-gray-900 mb-0.5"><strong>Delete Account</strong></p>
                            <p className="text-xs text-gray-500">Permanently delete your account and all associated data. This action cannot be undone.</p>
                          </div>
                          <button type="button" onClick={handleDeleteAccount} className="flex-shrink-0 h-10 px-4 rounded-xl text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition-colors">
                            <Trash2 className="size-4 mr-2" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-100 mt-2">
                      <button type="button" className="h-10 px-5 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                      <button type="button" onClick={handlePrivacySave} disabled={isSaving} className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm disabled:opacity-60 flex items-center gap-2">
                        {isSaving ? <><div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : "Save Settings"}
                      </button>
                    </div>
                  </div>
                )}
            </div>
          </div>
         </div>
        </div>
       </div>
      )}
     </>
   );
 }