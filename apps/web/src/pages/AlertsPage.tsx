import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom';
import { Bell, Trash } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { SeverityBadge } from '@/components/SeverityBadge';
import { useAlertStore } from '@/stores/useAlertStore';
import { useHorseStore } from '@/stores/useHorseStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { Alert } from '@/types';

const SEVERITY_FILTERS = ['all', 'high', 'medium', 'low'] as const;
const TYPE_FILTERS = ['all', 'health-decline', 'weight-change', 'step-deviation', 'performance-drop'] as const;
type SevFilter = typeof SEVERITY_FILTERS[number];
type TypeFilter = typeof TYPE_FILTERS[number];

export default function AlertsPage() {
  // === auto fetch-on-mount (backend planner) ===
  const fetchHorses = useHorseStore((s) => s.fetchHorses);
  useEffect(() => {
    fetchHorses();
  }, [fetchHorses]);
  // === end auto fetch-on-mount ===

  const alerts = useAlertStore((s) => s.alerts);
  const acknowledgeAlert = useAlertStore((s) => s.acknowledgeAlert);
  const deleteAlert = useAlertStore((s) => s.deleteAlert);
  const horses = useHorseStore((s) => s.horses);

  const [sevFilter, setSevFilter] = useState<SevFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const filtered = useMemo(() => {
    let list = alerts.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (sevFilter !== 'all') list = list.filter((a) => a.severity === sevFilter);
    if (typeFilter !== 'all') list = list.filter((a) => a.type === typeFilter);
    return list;
  }, [alerts, sevFilter, typeFilter]);

  const unacknowledgedCount = useMemo(
    () => filtered.filter((a) => !a.acknowledged).length,
    [filtered]
  );

  function handleAcknowledge(id: string) {
    acknowledgeAlert(id);
    toast.success('Alert acknowledged.');
  }

  function handleAcknowledgeAll() {
    const unack = filtered.filter((a) => !a.acknowledged);
    unack.forEach((a) => acknowledgeAlert(a.id));
    toast.success(`${unack.length} alert${unack.length !== 1 ? 's' : ''} acknowledged.`);
  }

  function handleDelete(id: string) {
    deleteAlert(id);
    toast.success('Alert deleted.');
  }

  function getHorseName(horseId: string): string {
    return horses.find((h) => h.id === horseId)?.name ?? 'Unknown';
  }

  function getHorseId(horseId: string): string | undefined {
    return horses.find((h) => h.id === horseId)?.id;
  }

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Alerts Center</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {unacknowledgedCount > 0
                ? `${unacknowledgedCount} unacknowledged alert${unacknowledgedCount !== 1 ? 's' : ''} require attention.`
                : 'All alerts reviewed.'}
            </p>
          </div>
          {unacknowledgedCount > 0 && (
            <Button size="sm" variant="outline" onClick={handleAcknowledgeAll}>
              Acknowledge All
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            {SEVERITY_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setSevFilter(f)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                  sevFilter === f
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border hover:border-primary/40'
                )}
              >
                {f === 'all' ? 'All severity' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {TYPE_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setTypeFilter(f)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                  typeFilter === f
                    ? 'bg-accent text-accent-foreground border-accent'
                    : 'bg-background text-muted-foreground border-border hover:border-accent/40'
                )}
              >
                {f === 'all' ? 'All types' : f.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Alert list */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-xl">
            <Bell size={36} className="text-muted-foreground mb-4" />
            <h2 className="text-base font-semibold text-foreground mb-2">
              All clear — no active alerts right now.
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mb-5">
              When a horse's step data deviates significantly from its baseline, alerts will appear here automatically.
            </p>
            <Link to="/horses">
              <Button size="sm">View Horses</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((alert: Alert) => {
              const horseId = getHorseId(alert.horseId);
              const horseName = getHorseName(alert.horseId);
              return (
                <div
                  key={alert.id}
                  className={cn(
                    `stat-card flex items-center gap-4 severity-${alert.severity}`,
                    alert.acknowledged && 'opacity-50'
                  )}
                >
                  <div className="shrink-0">
                    <SeverityBadge severity={alert.severity} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="text-xs font-semibold text-foreground capitalize">
                        {alert.type.replace(/-/g, ' ')}
                      </span>
                      <span className="text-muted-foreground text-xs">·</span>
                      {horseId ? (
                        <Link
                          to={`/horses/${horseId}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          {horseName}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">{horseName}</span>
                      )}
                      <span className="text-muted-foreground text-xs">·</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(alert.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{alert.message}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className="text-sm font-bold"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        color: alert.changeFromBaseline < 0 ? 'var(--health-danger)' : 'var(--health-good)',
                      }}
                    >
                      {alert.changeFromBaseline > 0 ? '+' : ''}{alert.changeFromBaseline}%
                    </span>
                    {!alert.acknowledged && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-7 px-2"
                        onClick={() => handleAcknowledge(alert.id)}
                      >
                        Acknowledge
                      </Button>
                    )}
                    <button
                      onClick={() => handleDelete(alert.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}