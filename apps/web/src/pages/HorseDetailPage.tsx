import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { ArrowLeft, Plus, ChevronDown, ChevronUp, Trash, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AddHorseDialog } from '@/components/AddHorseDialog';
import { DeleteHorseDialog } from '@/components/DeleteHorseDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SeverityBadge } from '@/components/SeverityBadge';
import { useHorseStore } from '@/stores/useHorseStore';
import { useSensorStore } from '@/stores/useSensorStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { computeHealthScore, computeDeviationPct, getScoreColor } from '@/lib/healthScore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { SensorReading } from '@/types';

const RANGE_OPTIONS = ['7d', '30d', '90d', 'All'] as const;
type Range = typeof RANGE_OPTIONS[number];

function filterByRange(readings: SensorReading[], range: Range): SensorReading[] {
  if (range === 'All') return readings;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return readings.filter((r) => new Date(r.recordedAt) >= cutoff);
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: { baseline: number | null } }>;
  label?: string;
}

function StepTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const steps = payload[0]?.value ?? 0;
  const baseline = payload[0]?.payload?.baseline;
  const deviation = baseline && baseline > 0 ? Math.round(((steps - baseline) / baseline) * 100) : null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <p className="text-muted-foreground">
        Steps:{' '}
        <span className="font-bold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
          {steps.toLocaleString()}
        </span>
      </p>
      {deviation !== null && (
        <p className="text-muted-foreground">
          vs baseline:{' '}
          <span
            className="font-bold"
            style={{
              color: deviation >= 0 ? 'var(--health-good)' : 'var(--health-danger)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {deviation >= 0 ? '+' : ''}{deviation}%
          </span>
        </p>
      )}
    </div>
  );
}

// Inner component that can safely use all hooks
function HorseDetailInner({ id }: { id: string }) {
  const horses = useHorseStore((s) => s.horses);
  const readings = useSensorStore((s) => s.readings);
  const alerts = useAlertStore((s) => s.alerts);
  const acknowledgeAlert = useAlertStore((s) => s.acknowledgeAlert);
  const deleteAlert = useAlertStore((s) => s.deleteAlert);
  const generateAlertsForHorse = useAlertStore((s) => s.generateAlertsForHorse);
  const navigate = useNavigate();

  const horse = useMemo(() => horses.find((h) => h.id === id), [horses, id]);
  const horseReadings = useMemo(
    () =>
      readings
        .filter((r) => r.horseId === id)
        .slice()
        .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()),
    [readings, id]
  );
  const horseAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.horseId === id)
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [alerts, id]
  );

  const [range, setRange] = useState<Range>('30d');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [expandedReadingId, setExpandedReadingId] = useState<string | null>(null);

  const filteredReadings = useMemo(() => filterByRange(horseReadings, range), [horseReadings, range]);

  const chartData = useMemo(() => {
    return filteredReadings.map((r) => ({
      date: new Date(r.recordedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      steps: r.stepsCount,
      baseline: horse?.baselineStepsPerDay ?? null,
    }));
  }, [filteredReadings, horse]);

  const score = useMemo(() => (horse ? computeHealthScore(horse, readings) : 0), [horse, readings]);
  const deviation = useMemo(() => (horse ? computeDeviationPct(horse, readings) : 0), [horse, readings]);
  const scoreColor = getScoreColor(score);
  const circumference = 251.2;
  const dashOffset = circumference - (score / 100) * circumference;

  function handleAcknowledge(alertId: string) {
    acknowledgeAlert(alertId);
    toast.success('Alert acknowledged.');
  }

  function handleGenerateAlerts() {
    if (!horse) return;
    const baseline = horse.baselineStepsPerDay ?? 0;
    if (baseline === 0) {
      toast.error('Set a baseline steps per day for this horse before generating alerts.');
      return;
    }
    generateAlertsForHorse(id, horseReadings, baseline);
    toast.success('Alerts checked and updated.');
  }

  function handleRecalculate() {
    if (!horse || horseReadings.length === 0) {
      toast.error('No readings to compute a baseline from.');
      return;
    }
    const avg = Math.round(
      horseReadings.reduce((sum, r) => sum + r.stepsCount, 0) / horseReadings.length
    );
    useHorseStore.getState().updateHorse(id, { baselineStepsPerDay: avg });
    toast.success(`Baseline updated to ${avg.toLocaleString()} steps/day.`);
  }

  if (!horse) return <Navigate to="/horses" replace />;

  const hasData = horseReadings.length > 0;

  const recentSessions = horseReadings.slice().reverse().slice(0, 20);

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto space-y-5">
        {/* Profile Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <Link
              to="/horses"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary mb-2 transition-colors"
            >
              <ArrowLeft size={12} /> Back to Horses
            </Link>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{horse.name}</h1>
              <StatusBadge status={horse.status} />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {horse.breed} · {horse.age}y · {horse.weightKg} kg
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              Edit Horse
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate(`/import?horseId=${id}`)}>
              Import Data
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash size={13} className="mr-1" /> Delete
            </Button>
          </div>
        </div>

        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-xl">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Plus size={24} className="text-primary" />
            </div>
            <h2 className="text-base font-semibold text-foreground mb-2">
              No sensor data for this horse yet.
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mb-5">
              Import a Metawear CSV file or add a manual session to begin tracking steps, establishing a baseline, and computing health scores.
            </p>
            <Button size="sm" onClick={() => navigate(`/import?horseId=${id}`)}>
              Import Sensor Data
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Health Score Panel */}
            <div className="stat-card flex flex-col items-center py-5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">
                Health Score
              </p>
              <div className="relative mb-4">
                <svg width="120" height="120" viewBox="0 0 120 120" className="-rotate-90">
                  <circle
                    cx="60" cy="60" r="40"
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="10"
                  />
                  <circle
                    cx="60" cy="60" r="40"
                    fill="none"
                    stroke={scoreColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="text-3xl font-bold"
                    style={{ fontFamily: 'var(--font-mono)', color: scoreColor }}
                  >
                    {score}
                  </span>
                  <span className="text-[10px] text-muted-foreground">/ 100</span>
                </div>
              </div>
              <span
                className="text-2xl font-bold mb-1"
                style={{
                  fontFamily: 'var(--font-mono)',
                  color: deviation >= 0 ? 'var(--health-good)' : 'var(--health-danger)',
                }}
              >
                {deviation >= 0 ? '▲' : '▼'} {Math.abs(deviation)}%
              </span>
              <p className="text-xs text-muted-foreground mb-1">vs. baseline</p>
              {horse.baselineStepsPerDay ? (
                <p className="text-xs text-muted-foreground">
                  Baseline:{' '}
                  <span className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-mono)' }}>
                    {horse.baselineStepsPerDay.toLocaleString()} steps/day
                  </span>
                </p>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                className="mt-4 text-xs"
                onClick={handleRecalculate}
              >
                <RefreshCw size={12} className="mr-1.5" /> Recalculate
              </Button>
            </div>

            {/* Step Chart */}
            <div className="stat-card lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Step History
                </p>
                <div className="flex items-center gap-1">
                  {RANGE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRange(r)}
                      className={cn(
                        'px-2.5 py-1 rounded text-xs font-medium border transition-colors',
                        range === r
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-muted-foreground border-border hover:border-primary/40'
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              {filteredReadings.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-center">
                  <p className="text-sm text-muted-foreground">
                    No data in this range — import sensor sessions to populate the chart.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      width={45}
                      tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
                    />
                    <Tooltip content={<StepTooltip />} />
                    {horse.baselineStepsPerDay ? (
                      <ReferenceLine
                        y={horse.baselineStepsPerDay}
                        stroke="hsl(var(--primary))"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        label={{
                          value: 'Baseline',
                          position: 'insideTopRight',
                          fontSize: 10,
                          fill: 'hsl(var(--primary))',
                        }}
                      />
                    ) : null}
                    <Bar
                      dataKey="steps"
                      fill="hsl(var(--primary))"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}

        {/* Session table */}
        {hasData && (
          <div className="stat-card">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Recent Sessions
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left pb-2 text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="text-left pb-2 text-xs font-semibold text-muted-foreground">Steps</th>
                    <th className="text-left pb-2 text-xs font-semibold text-muted-foreground hidden sm:table-cell">Duration</th>
                    <th className="text-left pb-2 text-xs font-semibold text-muted-foreground hidden md:table-cell">Source</th>
                    <th className="text-left pb-2 text-xs font-semibold text-muted-foreground hidden md:table-cell">Sync</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentSessions.map((r) => (
                    <>
                      <tr
                        key={r.id}
                        className="hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() =>
                          setExpandedReadingId(expandedReadingId === r.id ? null : r.id)
                        }
                      >
                        <td className="py-2 text-muted-foreground text-xs">
                          {new Date(r.recordedAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
                          {r.stepsCount.toLocaleString()}
                        </td>
                        <td className="py-2 text-muted-foreground text-xs hidden sm:table-cell">
                          {r.durationMinutes}m
                        </td>
                        <td className="py-2 hidden md:table-cell">
                          <Badge variant="outline" className="text-[10px]">
                            {r.source}
                          </Badge>
                        </td>
                        <td className="py-2 hidden md:table-cell">
                          <Badge
                            variant={r.syncedAt ? 'secondary' : 'default'}
                            className="text-[10px]"
                          >
                            {r.syncedAt ? 'Synced' : 'Pending'}
                          </Badge>
                        </td>
                        <td className="py-2">
                          {expandedReadingId === r.id ? (
                            <ChevronUp size={13} className="text-muted-foreground" />
                          ) : (
                            <ChevronDown size={13} className="text-muted-foreground" />
                          )}
                        </td>
                      </tr>
                      {expandedReadingId === r.id && (
                        <tr key={`${r.id}-exp`}>
                          <td colSpan={6} className="pb-3 pt-1">
                            <div className="bg-muted/40 rounded-lg px-3 py-2 text-xs space-y-1">
                              <p className="text-muted-foreground">
                                Session:{' '}
                                <span className="font-semibold text-foreground">
                                  {r.sessionLabel || '—'}
                                </span>
                              </p>
                              <p className="text-muted-foreground">
                                Accel X:{' '}
                                <span className="font-mono text-foreground">
                                  {r.accelerometerRawX.toFixed(4)}
                                </span>{' '}
                                Y:{' '}
                                <span className="font-mono text-foreground">
                                  {r.accelerometerRawY.toFixed(4)}
                                </span>{' '}
                                Z:{' '}
                                <span className="font-mono text-foreground">
                                  {r.accelerometerRawZ.toFixed(4)}
                                </span>
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Alerts Timeline */}
        {hasData && (
          <div className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Health Alerts
              </p>
              <Button size="sm" variant="outline" className="text-xs h-7" onClick={handleGenerateAlerts}>
                Check for Alerts
              </Button>
            </div>
            {horseAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No alerts recorded for this horse.
              </p>
            ) : (
              <div className="space-y-2">
                {horseAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border severity-${alert.severity}`,
                      alert.acknowledged && 'opacity-50'
                    )}
                  >
                    <SeverityBadge severity={alert.severity} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground capitalize">
                        {alert.type.replace(/-/g, ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                    </div>
                    <span
                      className="text-xs font-bold shrink-0"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        color:
                          alert.changeFromBaseline < 0 ? 'var(--health-danger)' : 'var(--health-good)',
                      }}
                    >
                      {alert.changeFromBaseline > 0 ? '+' : ''}{alert.changeFromBaseline}%
                    </span>
                    {!alert.acknowledged && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-6 px-2 shrink-0"
                        onClick={() => handleAcknowledge(alert.id)}
                      >
                        Acknowledge
                      </Button>
                    )}
                    <button
                      onClick={() => deleteAlert(alert.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <AddHorseDialog open={editOpen} onOpenChange={setEditOpen} initialData={horse} mode="edit" />
      <DeleteHorseDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        horse={horse}
        onDeleted={() => navigate('/horses')}
      />
    </AppShell>
  );
}

export default function HorseDetailPage() {
  // === auto fetch-on-mount (backend planner) ===
  const fetchSensorReadings = useSensorStore((s) => s.fetchSensorReadings);
  useEffect(() => {
    fetchSensorReadings();
  }, [fetchSensorReadings]);
  // === end auto fetch-on-mount ===

  const { id } = useParams<{ id: string }>();
  if (!id) return <Navigate to="/horses" replace />;
  return <HorseDetailInner id={id} />;
}