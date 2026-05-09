import { create } from 'zustand';
import { toast } from 'sonner';
import { apiUrl } from '@/lib/api';
import type { Horse } from '@/types';

interface HorseState {
  horses: Horse[];
  selectedHorseId: string | null;
  searchQuery: string;
  statusFilter: 'all' | 'active' | 'resting' | 'injured' | 'retired';
  loading: boolean;
  error: string | null;
  loaded: boolean;
  fetchHorses: () => Promise<void>;
  addHorse: (input: Omit<Horse, 'id' | 'createdAt'>) => Promise<void>;
  updateHorse: (id: string, updates: Partial<Omit<Horse, 'id' | 'createdAt'>>) => Promise<void>;
  deleteHorse: (id: string) => Promise<void>;
  selectHorse: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (filter: 'all' | 'active' | 'resting' | 'injured' | 'retired') => void;
}

export const useHorseStore = create<HorseState>()((set, get) => ({
  horses: [],
  selectedHorseId: null,
  searchQuery: '',
  statusFilter: 'all',
  loading: false,
  error: null,
  loaded: false,

  fetchHorses: async () => {
    if (get().loading || get().loaded) return;
    set({ loading: true, error: null });
    try {
      const res = await fetch(apiUrl('/api/horses'));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const horses = await res.json();
      set({ horses, loading: false, loaded: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load horses';
      set({ loading: false, error: message });
      toast.error(message);
    }
  },

  addHorse: async (input) => {
    try {
      const res = await fetch(apiUrl('/api/horses'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const newHorse: Horse = await res.json();
      set((state) => ({ horses: [...state.horses, newHorse] }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add horse';
      set({ error: message });
      toast.error(message);
    }
  },

  updateHorse: async (id, updates) => {
    const previous = get().horses;
    set((state) => ({
      horses: state.horses.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));
    try {
      const res = await fetch(apiUrl(`/api/horses/${id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updatedHorse: Horse = await res.json();
      set((state) => ({
        horses: state.horses.map((h) => (h.id === id ? updatedHorse : h)),
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update horse';
      set({ horses: previous, error: message });
      toast.error(message);
    }
  },

  deleteHorse: async (id) => {
    const previous = get().horses;
    set((state) => ({ horses: state.horses.filter((h) => h.id !== id) }));
    try {
      const res = await fetch(apiUrl(`/api/horses/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete the horse — restoring it';
      set({ horses: previous, error: message });
      toast.error('Could not delete the horse — restoring it');
    }
  },

  selectHorse: (id) => {
    set({ selectedHorseId: id });
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },

  setStatusFilter: (filter) => {
    set({ statusFilter: filter });
  },
}));