import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  FileText,
  Home,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Settings,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { AppNotification, BusinessProfile, NavTab } from '../types/app';

interface SidebarLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  business: BusinessProfile;
  userEmail?: string | null;
  isDemoSession: boolean;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
  onSignOut: () => void;
  onSwitchToGoogleAuth?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'photo-to-quote', label: 'Photo to Quote', icon: Camera },
  { id: 'quotations', label: 'Quotations', icon: FileText },
  { id: 'festivals', label: 'Festival Intelligence', icon: Calendar },
  { id: 'opportunities', label: 'Opportunity Hunter', icon: TrendingUp },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'risk-alerts', label: 'Risk Alerts', icon: AlertTriangle },
  { id: 'lost-sales', label: 'Lost Sales Recovery', icon: RefreshCw },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab,
  onSelectTab,
  business,
  userEmail,
  isDemoSession,
  notifications,
  onMarkNotificationsRead,
  onSignOut,
  onSwitchToGoogleAuth,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const greetingTitle = business.ownerName
    ? `Welcome back, ${business.ownerName}!`
    : 'Welcome to your business dashboard!';

  const avatarLetter = (business.ownerName || business.name || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B3B2E] text-white">
      <div className="px-5 py-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base tracking-tight leading-tight">
              UDYAM SAATHI
            </div>
            <div className="text-xs text-emerald-200/90 mt-0.5">
              Grow Smarter. Sell Better.
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button
          type="button"
          onClick={() => handleNavClick('settings')}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 transition-colors text-left cursor-pointer"
        >
          <Store className="w-4 h-4 text-emerald-300 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate">
              {business.name}
            </div>
            <div className="text-xs text-emerald-200/80 truncate">
              {business.isDemoMode || isDemoSession ? 'Demo Mode – Sample Data' : 'Live Business'}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {(isDemoSession || business.isDemoMode) && (
          <div className="no-print bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-amber-900">
            <span className="font-medium">
              Demo Mode – Sample Data {isDemoSession ? '(Browser preview)' : '(Loaded in your store)'}
            </span>
            {isDemoSession && onSwitchToGoogleAuth && (
              <button
                type="button"
                onClick={onSwitchToGoogleAuth}
                className="text-emerald-800 hover:text-emerald-950 font-semibold underline cursor-pointer"
              >
                Sign in with Google for live database &amp; AI photo reading
              </button>
            )}
          </div>
        )}

        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 hidden sm:flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-2xl font-bold text-slate-900 truncate">
                {greetingTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                {business.name} · Here&apos;s your business overview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                if (!notifOpen && unreadCount > 0) {
                  onMarkNotificationsRead();
                }
              }}
              aria-label="View notifications"
              className="relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-14 w-80 bg-white rounded-xl border border-slate-200 shadow-lg z-40 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-display font-semibold text-sm text-slate-900">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500 py-3">No new notifications.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.linkTab) onSelectTab(n.linkTab);
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center">
                {avatarLetter}
              </div>
              <div className="text-left max-w-[140px]">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {business.ownerName || business.name}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {userEmail || (isDemoSession ? 'Demo Preview' : 'Store Owner')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              title={isDemoSession ? 'Exit Demo Mode' : 'Sign out'}
              aria-label={isDemoSession ? 'Exit Demo Mode' : 'Sign out'}
              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
