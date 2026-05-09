import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom';
import { Plus, Search, MoreHorizontal, Eye, Edit, Trash } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AddHorseDialog } from '@/components/AddHorseDialog';
import { DeleteHorseDialog } from '@/components/DeleteHorseDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { useHorseStore } from '@/stores/useHorseStore';
import { useSensorStore } from '@/stores/useSensorStore';
import { computeHealthScore } from '@/lib/healthScore';
import type { Horse } from '@/types';

const STATUS_FILTERS = ['all', 'active', 'resting', 'injured', 'retired'] as const;

export default function HorsesPage() {
  // === auto fetch-on-mount (backend planner) ===
  const fetchSensorReadings = useSensorStore((s) => s.fetchSensorReadings);
  useEffect(() => {
    fetchSensorReadings();
  }, [fetchSensorReadings]);
  // === end auto fetch-on-mount ===

  const horses = useHorseStore((s) => s.horses);
  const searchQuery = useHorseStore((s) => s.searchQuery);
  const statusFilter = useHorseStore((s) => s.statusFilter);
  const setSearchQuery = useHorseStore((s) => s.setSearchQuery);
  const setStatusFilter = useHorseStore((s) => s.setStatusFilter);
  const readings = useSensorStore((s) => s.readings);

  const [addOpen, setAddOpen] = useState(false);
  const [editHorse, setEditHorse] = useState<Horse | null>(null);
  const [deleteHorse, setDeleteHorse] = useState<Horse | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = horses;
    if (statusFilter !== 'all') {
      list = list.filter((h) => h.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (h) => h.name.toLowerCase().includes(q) || h.breed.toLowerCase().includes(q)
      );
    }
    return list;
  }, [horses, statusFilter, searchQuery]);

  function getLastRecordingDate(horseId: string): string {
    const horseReadings = readings.filter((r) => r.horseId === horseId);
    if (horseReadings.length === 0) return '—';
    const last = horseReadings.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
    return new Date(last.recordedAt).toLocaleDateString();
  }

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Horse Roster</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage profiles, view health data, and import sensor sessions.
            </p>
          </div>
          <Button onClick={() => setAddOpen(true)} size="sm">
            <Plus size={14} className="mr-1.5" />
            Add Horse
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or breed..."
              className="pl-8 h-8 text-sm"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  statusFilter === f
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-primary'
                }`}
              >
                {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Table / Empty state */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-xl">
            <p className="text-base font-semibold text-foreground mb-1">
              No horses match your search — try adjusting your filters.
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              If you have not added any horses yet, click Add Horse to create the first profile.
            </p>
            <Button onClick={() => setAddOpen(true)} size="sm">
              <Plus size={13} className="mr-1.5" />
              Add Horse
            </Button>
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Breed</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Age</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Weight (kg)</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Health</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden xl:table-cell">Last Recording</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((horse) => {
                  const score = computeHealthScore(horse, readings);
                  return (
                    <tr key={horse.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Link
                          to={`/horses/${horse.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {horse.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{horse.breed}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{horse.age}y</td>
                      <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{horse.weightKg}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={horse.status} />
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span
                          className="font-bold text-sm"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {score > 0 ? score : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs hidden xl:table-cell">
                        {getLastRecordingDate(horse.id)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === horse.id ? null : horse.id)}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                          {openMenuId === horse.id && (
                            <div className="absolute right-0 top-8 z-50 w-40 bg-card border border-border rounded-lg shadow-lg overflow-hidden">
                              <Link
                                to={`/horses/${horse.id}`}
                                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors"
                                onClick={() => setOpenMenuId(null)}
                              >
                                <Eye size={13} /> View Profile
                              </Link>
                              <button
                                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted w-full text-left transition-colors"
                                onClick={() => { setEditHorse(horse); setOpenMenuId(null); }}
                              >
                                <Edit size={13} /> Edit
                              </button>
                              <button
                                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-destructive/10 text-destructive w-full text-left transition-colors"
                                onClick={() => { setDeleteHorse(horse); setOpenMenuId(null); }}
                              >
                                <Trash size={13} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddHorseDialog open={addOpen} onOpenChange={setAddOpen} />
      <AddHorseDialog
        open={!!editHorse}
        onOpenChange={(v) => !v && setEditHorse(null)}
        initialData={editHorse}
        mode="edit"
      />
      <DeleteHorseDialog
        open={!!deleteHorse}
        onOpenChange={(v) => !v && setDeleteHorse(null)}
        horse={deleteHorse}
      />
    </AppShell>
  );
}