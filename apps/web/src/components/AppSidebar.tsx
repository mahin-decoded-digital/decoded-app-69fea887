import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Bell, Upload, LogOut, RefreshCw } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSensorStore } from '@/stores/useSensorStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useMemo } from 'react';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/horses', label: 'Horses', icon: Users },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/import', label: 'Import Data', icon: Upload },
];

export function AppSidebar() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const pendingSyncCount = useSensorStore((s) => s.pendingSyncCount);
  const readings = useSensorStore((s) => s.readings);
  const markSynced = useSensorStore((s) => s.markSynced);
  const alerts = useAlertStore((s) => s.alerts);

  const unacknowledgedCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts]
  );

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function handleSync() {
    const pending = readings.filter((r) => r.syncedAt === null).map((r) => r.id);
    if (pending.length === 0) {
      toast.info('All readings are already synced.');
      return;
    }
    markSynced(pending);
    toast.success(`${pending.length} readings synced successfully.`);
  }

  return (
    <aside
      className="flex flex-col h-screen fixed top-0 left-0 z-40 border-r border-border bg-card"
      style={{ width: 'var(--sidebar-width)' }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-border">
        <img
          src="https://decoded-studios-storage.s3.ap-southeast-2.amazonaws.com/public/logo-gravity-5f7068bb.jpg"
          alt="EquiPulse Logo"
          className="h-8 w-auto object-contain"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold leading-tight text-foreground truncate">EquiPulse</p>
          <p className="text-[10px] text-muted-foreground leading-tight truncate">Performance Tracker</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn('sidebar-nav-link', isActive && 'active')
            }
          >
            <Icon size={16} />
            <span className="flex-1">{label}</span>
            {to === '/alerts' && unacknowledgedCount > 0 && (
              <span className="ml-auto text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full px-1.5 py-0.5 leading-none">
                {unacknowledgedCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Sync status */}
      <div className="px-3 pb-3">
        <button
          onClick={handleSync}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium border transition-colors',
            pendingSyncCount > 0
              ? 'border-primary/40 bg-primary/5 text-primary hover:bg-primary/10'
              : 'border-border text-muted-foreground hover:bg-muted'
          )}
        >
          <RefreshCw size={13} />
          <span className="flex-1 text-left">
            {pendingSyncCount > 0 ? `${pendingSyncCount} pending` : 'All synced'}
          </span>
          {pendingSyncCount > 0 && (
            <span className="text-[10px] font-semibold">Sync Now</span>
          )}
        </button>
      </div>

      {/* User */}
      <div className="border-t border-border px-3 py-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
            {currentUser?.name?.charAt(0)?.toUpperCase() ?? 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{currentUser?.name}</p>
            <p className="text-[10px] text-muted-foreground truncate">{currentUser?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <LogOut size={13} />
          Logout
        </button>
      </div>
    </aside>
  );
}
