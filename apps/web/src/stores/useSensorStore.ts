import { create } from 'zustand';
import { toast } from 'sonner';
import { apiUrl } from '@/lib/api';
import type { SensorReading, ImportSession } from '@/types';

interface SensorState {
  readings: SensorReading[];
  importSessions: ImportSession[];
  pendingSyncCount: number;
  isImporting: boolean;
  importError: string | null;
  loading: boolean;
  loaded: boolean;
  error: string | null;
  addReadings: (readings: Omit<SensorReading, 'id' | 'createdAt'>[]) => Promise<void>;
  addManualReading: (input: Omit<SensorReading, 'id' | 'createdAt' | 'source'>) => Promise<void>;
  importFromCSV: (horseId: string, csvText: string, fileName: string) => ImportSession;
  markSynced: (readingIds: string[]) => Promise<void>;
  deleteReadingsForHorse: (horseId: string) => Promise<void>;
  setImporting: (value: boolean) => void;
  setImportError: (error: string | null) => void;
  fetchSensorReadings: () => Promise<void>;
}

function parseCSVRows(csvText: string, horseId: string): { valid: Omit<SensorReading, 'id' | 'createdAt'>[]; failed: number } {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return { valid: [], failed: 0 };
  const dataLines = lines.slice(1);
  const valid: Omit<SensorReading, 'id' | 'createdAt'>[] = [];
  let failed = 0;

  for (const line of dataLines) {
    try {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const recordedAt = new Date(cols[0]);
      const stepsCount = parseFloat(cols[1]);
      const durationMinutes = parseFloat(cols[2]);
      const accelerometerRawX = parseFloat(cols[3] ?? '0');
      const accelerometerRawY = parseFloat(cols[4] ?? '0');
      const accelerometerRawZ = parseFloat(cols[5] ?? '0');
      const sessionLabel = cols[6] ?? 'Imported Session';

      if (isNaN(recordedAt.getTime()) || isNaN(stepsCount) || isNaN(durationMinutes)) {
        failed++;
        continue;
      }

      valid.push({
        horseId,
        recordedAt,
        stepsCount,
        durationMinutes,
        accelerometerRawX: isNaN(accelerometerRawX) ? 0 : accelerometerRawX,
        accelerometerRawY: isNaN(accelerometerRawY) ? 0 : accelerometerRawY,
        accelerometerRawZ: isNaN(accelerometerRawZ) ? 0 : accelerometerRawZ,
        sessionLabel,
        syncedAt: null,
        source: 'csv-import',
      });
    } catch {
      failed++;
    }
  }
  return { valid, failed };
}

export const useSensorStore = create<SensorState>()(
  (set, get) => ({
    readings: [],
    importSessions: [],
    pendingSyncCount: 0,
    isImporting: false,
    importError: null,
    loading: false,
    loaded: false,
    error: null,

    fetchSensorReadings: async () => {
      if (get().loading || get().loaded) return;
      set({ loading: true, error: null });
      try {
        const res = await fetch(apiUrl('/api/sensorReadings'));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const readings = await res.json();
        const pendingSyncCount = readings.filter((r: SensorReading) => r.syncedAt === null).length;
        set({ readings, pendingSyncCount, loading: false, loaded: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load sensor readings';
        set({ loading: false, error: message });
        toast.error(message);
      }
    },

    addReadings: async (newReadings) => {
      try {
        const created: SensorReading[] = [];
        for (const r of newReadings) {
          const res = await fetch(apiUrl('/api/sensorReadings'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(r),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const saved: SensorReading = await res.json();
          created.push(saved);
        }
        const unsynced = created.filter((r) => r.syncedAt === null).length;
        set((state) => ({
          readings: [...state.readings, ...created],
          pendingSyncCount: state.pendingSyncCount + unsynced,
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to add readings';
        set({ error: message });
        toast.error(message);
      }
    },

    addManualReading: async (input) => {
      try {
        const res = await fetch(apiUrl('/api/sensorReadings'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...input, source: 'manual' }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const reading: SensorReading = await res.json();
        set((state) => ({ readings: [...state.readings, reading] }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to add manual reading';
        set({ error: message });
        toast.error(message);
      }
    },

    importFromCSV: (horseId, csvText, fileName) => {
      const { valid, failed } = parseCSVRows(csvText, horseId);
      const status: ImportSession['status'] = valid.length === 0 ? 'failed' : 'complete';

      const session: ImportSession = {
        id: crypto.randomUUID(),
        createdAt: new Date(),
        horseId,
        fileName,
        rowsImported: valid.length,
        rowsFailed: failed,
        status,
        errorMessage: status === 'failed' ? 'No valid rows could be parsed from the file.' : null,
      };

      set((state) => ({
        importSessions: [...state.importSessions, session],
      }));

      if (valid.length > 0) {
        const store = get();
        store.addReadings(valid).catch(() => {});
      }

      return session;
    },

    markSynced: async (readingIds) => {
      const previous = get().readings;
      const now = new Date();
      const updated = previous.map((r) =>
        readingIds.includes(r.id) ? { ...r, syncedAt: now } : r
      );
      const pendingSyncCount = updated.filter((r) => r.syncedAt === null).length;
      set({ readings: updated, pendingSyncCount });

      try {
        for (const id of readingIds) {
          const reading = updated.find((r) => r.id === id);
          if (!reading) continue;
          const res = await fetch(apiUrl(`/api/sensorReadings/${id}`), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reading),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
        }
      } catch (err) {
        const prevPendingSyncCount = previous.filter((r) => r.syncedAt === null).length;
        set({ readings: previous, pendingSyncCount: prevPendingSyncCount });
        const message = err instanceof Error ? err.message : 'Failed to mark readings as synced';
        set({ error: message });
        toast.error(message);
      }
    },

    deleteReadingsForHorse: async (horseId) => {
      const previous = get().readings;
      const toDelete = previous.filter((r) => r.horseId === horseId);
      const remaining = previous.filter((r) => r.horseId !== horseId);
      const pendingSyncCount = remaining.filter((r) => r.syncedAt === null).length;
      set({ readings: remaining, pendingSyncCount });

      try {
        for (const reading of toDelete) {
          const res = await fetch(apiUrl(`/api/sensorReadings/${reading.id}`), {
            method: 'DELETE',
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
        }
      } catch (err) {
        const prevPendingSyncCount = previous.filter((r) => r.syncedAt === null).length;
        set({ readings: previous, pendingSyncCount: prevPendingSyncCount });
        const message = err instanceof Error ? err.message : 'Failed to delete readings — restoring them';
        set({ error: message });
        toast.error(message);
      }
    },

    setImporting: (value) => {
      set({ isImporting: value });
    },

    setImportError: (error) => {
      set({ importError: error });
    },
  })
);