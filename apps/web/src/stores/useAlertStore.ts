import { create } from 'zustand';
import { toast } from 'sonner';
import { apiUrl } from '@/lib/api';
import type { Alert, SensorReading } from '@/types';

interface AlertState {
  alerts: Alert[];
  loading: boolean;
  error: string | null;
  loaded: boolean;
  fetchAlerts: () => Promise<void>;
  addAlert: (input: Omit<Alert, 'id' | 'createdAt'>) => Promise<void>;
  acknowledgeAlert: (id: string) => Promise<void>;
  deleteAlert: (id: string) => Promise<void>;
  deleteAlertsForHorse: (horseId: string) => Promise<void>;
  generateAlertsForHorse: (horseId: string, readings: SensorReading[], baseline: number) => void;
}

export const useAlertStore = create<AlertState>()(
  (set, get) => ({
    alerts: [],
    loading: false,
    error: null,
    loaded: false,

    fetchAlerts: async () => {
      if (get().loading || get().loaded) return;
      set({ loading: true, error: null });
      try {
        const res = await fetch(apiUrl('/api/alerts'));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const alerts = await res.json();
        set({ alerts, loading: false, loaded: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load alerts';
        set({ loading: false, error: message });
        toast.error(message);
      }
    },

    addAlert: async (input) => {
      try {
        const res = await fetch(apiUrl('/api/alerts'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const alert = await res.json();
        set((state) => ({ alerts: [...state.alerts, alert] }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to add alert';
        set({ error: message });
        toast.error(message);
      }
    },

    acknowledgeAlert: async (id) => {
      const previous = get().alerts;
      set((state) => ({
        alerts: state.alerts.map((a) =>
          a.id === id ? { ...a, acknowledged: true, acknowledgedAt: new Date() } : a
        ),
      }));
      try {
        const res = await fetch(apiUrl(`/api/alerts/${id}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ acknowledged: true, acknowledgedAt: new Date() }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const updated = await res.json();
        set((state) => ({
          alerts: state.alerts.map((a) => (a.id === id ? updated : a)),
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to acknowledge alert';
        set({ alerts: previous, error: message });
        toast.error(message);
      }
    },

    deleteAlert: async (id) => {
      const previous = get().alerts;
      set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) }));
      try {
        const res = await fetch(apiUrl(`/api/alerts/${id}`), { method: 'DELETE' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not delete the alert — restoring it';
        set({ alerts: previous, error: message });
        toast.error(message);
      }
    },

    deleteAlertsForHorse: async (horseId) => {
      const previous = get().alerts;
      const toDelete = previous.filter((a) => a.horseId === horseId);
      set((state) => ({ alerts: state.alerts.filter((a) => a.horseId !== horseId) }));
      try {
        await Promise.all(
          toDelete.map(async (alert) => {
            const res = await fetch(apiUrl(`/api/alerts/${alert.id}`), { method: 'DELETE' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
          })
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not delete alerts for horse — restoring them';
        set({ alerts: previous, error: message });
        toast.error(message);
      }
    },

    generateAlertsForHorse: (horseId, readings, baseline) => {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const recent = readings.filter(
        (r) => r.horseId === horseId && new Date(r.recordedAt) >= sevenDaysAgo
      );

      if (recent.length === 0) return;

      const avgSteps = recent.reduce((sum, r) => sum + r.stepsCount, 0) / recent.length;
      const deviation = baseline > 0 ? (avgSteps - baseline) / baseline : 0;
      const deviationPct = Math.round(deviation * 100);

      const newAlerts: Omit<Alert, 'id' | 'createdAt'>[] = [];

      if (Math.abs(deviation) > 0.35) {
        newAlerts.push({
          horseId,
          type: 'health-decline',
          severity: 'high',
          message: `Step count has deviated ${deviationPct > 0 ? '+' : ''}${deviationPct}% from baseline over the last 7 days — review immediately.`,
          changeFromBaseline: deviationPct,
          acknowledged: false,
          acknowledgedAt: null,
        });
      } else if (Math.abs(deviation) > 0.20) {
        newAlerts.push({
          horseId,
          type: 'step-deviation',
          severity: 'medium',
          message: `Step count has deviated ${deviationPct > 0 ? '+' : ''}${deviationPct}% from baseline over the last 7 days.`,
          changeFromBaseline: deviationPct,
          acknowledged: false,
          acknowledgedAt: null,
        });
      }

      if (newAlerts.length > 0) {
        newAlerts.forEach((alertInput) => {
          get().addAlert(alertInput);
        });
      }
    },
  })
);