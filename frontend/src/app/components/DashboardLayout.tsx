import { useState } from "react";
import {
  LogOut, LayoutDashboard, Plane, Menu, X, Settings, ChevronDown,
  Building2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { MainDashboard } from "./MainDashboard";
import { OFWServices } from "./OFWServices";
import { Settings as SettingsComponent } from "./Settings";
import { NotificationDropdown } from "./NotificationDropdown";
import { LogoutConfirmDialog } from "./LogoutConfirmDialog";

interface DashboardLayoutProps {
  userRole: string;
  onLogout: () => void;
}

export function DashboardLayout({ userRole, onLogout }: DashboardLayoutProps) {
  const [activeMenu, setActiveMenu]         = useState("dashboard");
  const [sidebarOpen, setSidebarOpen]       = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen]     = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const menuItems = [
    { id: "dashboard",    label: "Dashboard",           icon: LayoutDashboard },
    { id: "ofw-services", label: "OFW / OWWA Services", icon: Plane },
    { id: "settings",     label: "Settings",            icon: Settings },
  ];

  const handleMenuClick = (menuId: string) => {
    setActiveMenu(menuId);
    setSidebarOpen(false);
  };

  const handleLogoutConfirm = () => {
    setShowLogoutDialog(false);
    onLogout();
  };

  // Role badge color
  const roleBadgeColor =
    userRole === "Administrator"
      ? "bg-blue-600"
      : userRole === "Supervisor"
      ? "bg-violet-600"
      : "bg-slate-500";

  return (
    <div className="relative bg-white h-screen w-full overflow-hidden">

      {/* ── Top header ─────────────────────────────────────────────────── */}
      <header className="absolute left-0 right-0 top-0 h-[56px] bg-white border-b border-gray-200 shadow-sm z-20 flex items-center justify-between px-4 sm:px-6">

        {/* Left — logo + mobile toggle */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden text-gray-700 hover:bg-gray-100"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu className="size-5" />
          </Button>
          {/* App name visible in header when sidebar is collapsed */}
          {sidebarCollapsed && (
            <div className="hidden lg:flex items-center gap-2">
              <Building2 className="size-5 text-blue-600" />
              <span className="text-sm font-semibold text-gray-900">MSWD-PMS</span>
            </div>
          )}
        </div>

        {/* Right — notifications + user menu */}
        <div className="flex items-center gap-3">
          <NotificationDropdown />

          <div className="relative flex items-center gap-2 border-l border-gray-200 pl-3">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 hover:bg-gray-100 rounded-lg px-2 py-1.5 transition-colors"
            >
              <Avatar className="size-7">
                <AvatarFallback className={`${roleBadgeColor} text-white text-xs font-semibold`}>
                  {userRole.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium text-gray-800">
                {userRole}
              </span>
              <ChevronDown className="size-3.5 text-gray-500 hidden sm:block" />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{userRole}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Active session</p>
                  </div>
                  <button
                    onClick={() => { setUserMenuOpen(false); setActiveMenu("settings"); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-gray-50 transition-colors text-left"
                  >
                    <Settings className="size-4 text-gray-500" />
                    <span className="text-sm text-gray-800">Settings</span>
                  </button>
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    onClick={() => { setUserMenuOpen(false); setShowLogoutDialog(true); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-red-50 transition-colors text-left"
                  >
                    <LogOut className="size-4 text-red-500" />
                    <span className="text-sm text-red-600 font-medium">Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile sidebar overlay ──────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed lg:absolute left-0 top-[56px] bottom-0 bg-white border-r border-gray-200
          shadow-sm z-30 transition-all duration-300 ease-in-out flex flex-col
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          ${sidebarCollapsed ? "w-[68px]" : "w-[260px]"}
        `}
      >
        {/* Sidebar header — logo + collapse toggle */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 flex-shrink-0">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5">
              <div className="size-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Building2 className="size-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 leading-tight">MSWD-PMS</p>
                <p className="text-[10px] text-gray-500 leading-tight">Program Management</p>
              </div>
            </div>
          )}
          {/* Desktop collapse toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:flex text-gray-600 hover:bg-gray-100 ml-auto"
          >
            <Menu className="size-4" />
          </Button>
          {/* Mobile close */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(false)}
            className="flex lg:hidden text-gray-600 hover:bg-gray-100"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {menuItems.map((item) => {
            const Icon  = item.icon;
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left
                  ${isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"}
                `}
              >
                <Icon className="size-5 flex-shrink-0" />
                {!sidebarCollapsed && (
                  <span className="text-sm font-medium">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar footer — user info + logout */}
        <div className="border-t border-gray-200 p-3 flex-shrink-0">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3 px-2 py-2 mb-2 rounded-lg bg-gray-50">
              <Avatar className="size-8 flex-shrink-0">
                <AvatarFallback className={`${roleBadgeColor} text-white text-xs font-semibold`}>
                  {userRole.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{userRole}</p>
                <p className="text-xs text-gray-500">Active</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setShowLogoutDialog(true)}
            title={sidebarCollapsed ? "Logout" : undefined}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left text-red-600 hover:bg-red-50 font-medium"
          >
            <LogOut className="size-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <main
        className={`
          absolute top-[56px] right-0 bottom-0 bg-gray-50 overflow-hidden
          transition-all duration-300 ease-in-out
          ${sidebarCollapsed ? "left-0 lg:left-[68px]" : "left-0 lg:left-[260px]"}
        `}
      >
        {activeMenu === "dashboard" && (
          <MainDashboard onNavigate={(view) => setActiveMenu(view)} userRole={userRole} />
        )}
        {activeMenu === "ofw-services" && <OFWServices />}
        {activeMenu === "settings" && <SettingsComponent />}
        {activeMenu !== "dashboard" &&
          activeMenu !== "ofw-services" &&
          activeMenu !== "settings" && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center px-4">
                <p className="text-gray-600 text-lg font-medium">Coming Soon</p>
                <p className="text-gray-500 text-sm mt-1">This module is under development</p>
              </div>
            </div>
          )}
      </main>

      {/* Logout confirm dialog */}
      <LogoutConfirmDialog
        isOpen={showLogoutDialog}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </div>
  );
}
