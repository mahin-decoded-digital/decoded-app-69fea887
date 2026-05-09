import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom';
import { Plus, AlertTriangle, Users, Activity, Wifi } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AddHorseDialog } from '@/components/AddHorseDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SeverityBadge } from '@/components/SeverityBadge';
import { useHorseStore } from '@/stores/useHorseStore';
import { useSensorStore } from '@/stores/useSensorStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { computeHealthScore, computeDeviationPct, getScoreColor } from '@/lib/healthScore';
import { toast } from 'sonner';

export default function DashboardPage() {
  // === auto fetch-on-mount (backend planner) ===
  const fetchSensorReadings = useSensorStore((s) => s.fetchSensorReadings);
  useEffect(() => {
    fetchSensorReadings();
  }, [fetchSensorReadings]);
  // === end auto fetch-on-mount ===

  const horses = useHorseStore((s) => s.horses);
  const readings = useSensorStore((s) => s.readings);
  const pendingSyncCount = useSensorStore((s) => s.pendingSyncCount);
  const alerts = useAlertStore((s) => s.alerts);
  const acknowledgeAlert = useAlertStore((s) => s.acknowledgeAlert);
  const navigate = useNavigate();
  const [addOpen, setAddOpen] = useState(false);

  const unacknowledged = useMemo(
    () => alerts.filter((a) => !a.acknowledged).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
    [alerts]
  );

  const horsesWithAlerts = useMemo(
    () => new Set(unacknowledged.map((a) => a.horseId)).size,
    [unacknowledged]
  );

  const avgHealthScore = useMemo(() => {
    if (horses.length === 0) return 0;
    const total = horses.reduce((sum, h) => sum + computeHealthScore(h, readings), 0);
    return Math.round(total / horses.length);
  }, [horses, readings]);

  function handleAcknowledge(id: string) {
    acknowledgeAlert(id);
    toast.success('Alert acknowledged.');
  }

  const isEmpty = horses.length === 0;

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Fleet health at a glance.</p>
          </div>
          <Button onClick={() => setAddOpen(true)} size="sm">
            <Plus size={14} className="mr-1.5" />
            Add Horse
          </Button>
        </div>

        {isEmpty ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Users size={28} className="text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Your stable is empty — add your first horse to get started.
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mb-6">
              Once you add horses and import sensor data, this dashboard will show health scores, alerts, and performance trends across your entire herd.
            </p>
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={14} className="mr-1.5" />
              Add First Horse
            </Button>
          </div>
        ) : (
          <>
            {/* Fleet Summary Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => navigate('/horses')}
                className="stat-card text-left hover:shadow-md transition-shadow"
              >
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Total Horses</p>
                <p className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
                  {horses.length}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <Users size={12} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">registered profiles</span>
                </div>
              </button>

              <button
                onClick={() => navigate('/alerts')}
                className="stat-card text-left hover:shadow-md transition-shadow"
              >
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Active Alerts</p>
                <p className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
                  {unacknowledged.length}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <AlertTriangle size={12} className={unacknowledged.length > 0 ? 'text-destructive' : 'text-muted-foreground'} />
                  <span className="text-xs text-muted-foreground">{horsesWithAlerts} horse{horsesWithAlerts !== 1 ? 's' : ''} flagged</span>
                </div>
              </button>

              <div className="stat-card">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Avg Health Score</p>
                <p
                  className="text-2xl font-bold"
                  style={{ fontFamily: 'var(--font-mono)', color: getScoreColor(avgHealthScore) }}
                >
                  {avgHealthScore}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <Activity size={12} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">population average</span>
                </div>
              </div>

              <div className="stat-card">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Unsynced Readings</p>
                <p className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
                  {pendingSyncCount}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <Wifi size={12} className={pendingSyncCount > 0 ? 'text-primary' : 'text-muted-foreground'} />
                  <span className="text-xs text-muted-foreground">pending sync</span>
                </div>
              </div>
            </div>

            {/* Active Alerts Panel */}
            {unacknowledged.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-foreground">Active Alerts</h2>
                  <Link to="/alerts" className="text-xs text-primary hover:underline">View all</Link>
                </div>
                <div className="space-y-2">
                  {unacknowledged.map((alert) => {
                    const horse = horses.find((h) => h.id === alert.horseId);
                    return (
                      <div
                        key={alert.id}
                        className={`stat-card flex items-center gap-4 severity-${alert.severity}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <SeverityBadge severity={alert.severity} />
                            <span className="text-xs text-muted-foreground capitalize">
                              {alert.type.replace(/-/g, ' ')}
                            </span>
                            {horse && (
                              <Link
                                to={`/horses/${horse.id}`}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                {horse.name}
                              </Link>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-sm font-bold`}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: alert.changeFromBaseline < 0 ? 'var(--health-danger)' : 'var(--health-good)',
                            }}
                          >
                            {alert.changeFromBaseline > 0 ? '+' : ''}{alert.changeFromBaseline}%
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAcknowledge(alert.id)}
                            className="text-xs h-7 px-2"
                          >
                            Acknowledge
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Horse Roster Grid */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-foreground">Horse Roster</h2>
                <Link to="/horses" className="text-xs text-primary hover:underline">Manage all</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {horses.map((horse) => {
                  const score = computeHealthScore(horse, readings);
                  const deviation = computeDeviationPct(horse, readings);
                  const color = getScoreColor(score);
                  const horseReadings = readings.filter((r) => r.horseId === horse.id);
                  const lastReading = horseReadings.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
                  return (
                    <Link
                      key={horse.id}
                      to={`/horses/${horse.id}`}
                      className="stat-card block hover:shadow-md transition-shadow group"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                            {horse.name}
                          </p>
                          <p className="text-xs text-muted-foreground">{horse.breed}</p>
                        </div>
                        <StatusBadge status={horse.status} />
                      </div>
                      <div className="flex items-center gap-3 mt-3">
                        <div className="text-center">
                          <p className="text-xl font-bold" style={{ fontFamily: 'var(--font-mono)', color }}>
                            {score}
                          </p>
                          <p className="text-[10px] text-muted-foreground">Health</p>
                        </div>
                        <div className="h-8 w-px bg-border" />
                        <div className="text-center">
                          <p
                            className="text-sm font-bold"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: deviation >= 0 ? 'var(--health-good)' : 'var(--health-danger)',
                            }}
                          >
                            {deviation >= 0 ? '+' : ''}{deviation}%
                          </p>
                          <p className="text-[10px] text-muted-foreground">vs. baseline</p>
                        </div>
                        <div className="h-8 w-px bg-border" />
                        <div className="text-center">
                          <p className="text-sm font-bold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
                            {lastReading ? lastReading.stepsCount.toLocaleString() : '—'}
                          </p>
                          <p className="text-[10px] text-muted-foreground">last steps</p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      <AddHorseDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
}