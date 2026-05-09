import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom';
import { Upload, FileText, X, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useSensorStore } from '@/stores/useSensorStore';
import { useHorseStore } from '@/stores/useHorseStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { ImportSession } from '@/types';

function parsePreview(csvText: string): string[][] {
  const lines = csvText.trim().split('\n').slice(0, 11);
  return lines.map((l) => l.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
}

export default function ImportPage() {
  // === auto fetch-on-mount (backend planner) ===
  const fetchSensorReadings = useSensorStore((s) => s.fetchSensorReadings);
  useEffect(() => {
    fetchSensorReadings();
  }, [fetchSensorReadings]);
  // === end auto fetch-on-mount ===

  const [searchParams] = useSearchParams();
  const preselectedHorseId = searchParams.get('horseId') ?? '';

  const horses = useHorseStore((s) => s.horses);
  const importSessions = useSensorStore((s) => s.importSessions);
  const importFromCSV = useSensorStore((s) => s.importFromCSV);
  const addManualReading = useSensorStore((s) => s.addManualReading);
  const isImporting = useSensorStore((s) => s.isImporting);
  const importError = useSensorStore((s) => s.importError);
  const setImporting = useSensorStore((s) => s.setImporting);
  const setImportError = useSensorStore((s) => s.setImportError);

  const [selectedHorseId, setSelectedHorseId] = useState(preselectedHorseId);
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<string[][] | null>(null);
  const [lastSession, setLastSession] = useState<ImportSession | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual entry state
  const [manualOpen, setManualOpen] = useState(false);
  const [manualDate, setManualDate] = useState('');
  const [manualSteps, setManualSteps] = useState('');
  const [manualDuration, setManualDuration] = useState('');
  const [manualLabel, setManualLabel] = useState('');
  const [manualErrors, setManualErrors] = useState<Record<string, string>>({});

  const sortedSessions = useMemo(
    () => importSessions.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [importSessions]
  );

  function getHorseName(horseId: string): string {
    return horses.find((h) => h.id === horseId)?.name ?? 'Unknown';
  }

  function handleFile(f: File) {
    setFile(f);
    setLastSession(null);
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setCsvText(text);
      setPreview(parsePreview(text));
    };
    reader.readAsText(f);
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.name.endsWith('.csv')) {
      handleFile(dropped);
    } else {
      toast.error('Please drop a .csv file.');
    }
  }, []);

  function handleConfirmImport() {
    if (!selectedHorseId) {
      toast.error('Please select a horse before uploading data.');
      return;
    }
    if (!csvText || !file) {
      toast.error('No file loaded. Please select a CSV first.');
      return;
    }
    setImporting(true);
    try {
      const session = importFromCSV(selectedHorseId, csvText, file.name);
      setLastSession(session);
      if (session.status === 'failed') {
        setImportError('Could not parse this file. Please check the format matches the Metawear MetaMotion S export.');
        toast.error('Import failed — no valid rows parsed.');
      } else {
        const horse = horses.find((h) => h.id === selectedHorseId);
        toast.success(`${session.rowsImported} readings imported for ${horse?.name ?? 'horse'}.`);
      }
    } catch {
      setImportError('Could not parse this file. Please check the format matches the Metawear MetaMotion S export.');
      toast.error('Import failed — unexpected parse error.');
    } finally {
      setImporting(false);
    }
  }

  function handleCancel() {
    setFile(null);
    setCsvText('');
    setPreview(null);
    setLastSession(null);
    setImportError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleManualSubmit() {
    const errs: Record<string, string> = {};
    if (!selectedHorseId) errs.horse = 'Please select a horse first.';
    if (!manualDate) errs.date = 'Date is required.';
    if (!manualSteps || isNaN(Number(manualSteps))) errs.steps = 'Valid step count required.';
    if (!manualDuration || isNaN(Number(manualDuration))) errs.duration = 'Valid duration required.';
    if (Object.keys(errs).length > 0) {
      setManualErrors(errs);
      return;
    }
    setManualErrors({});
    addManualReading({
      horseId: selectedHorseId,
      recordedAt: new Date(manualDate),
      stepsCount: Number(manualSteps),
      durationMinutes: Number(manualDuration),
      accelerometerRawX: 0,
      accelerometerRawY: 0,
      accelerometerRawZ: 0,
      sessionLabel: manualLabel || 'Manual Entry',
      syncedAt: null,
    });
    toast.success('Manual reading added successfully.');
    setManualDate('');
    setManualSteps('');
    setManualDuration('');
    setManualLabel('');
  }

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">Import Sensor Data</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Upload a CSV file exported from a Metawear MetaMotion S sensor, or enter a session manually.
          </p>
        </div>

        {/* Sensor guide image */}
        <div className="rounded-xl overflow-hidden border border-border" style={{ maxHeight: 200 }}>
          <img
            src="https://images.pexels.com/photos/7882874/pexels-photo-7882874.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
            alt="Metawear sensor attached to horse leg for gait tracking"
            crossOrigin="anonymous"
            className="w-full object-cover"
            style={{ maxHeight: 200 }}
          />
        </div>

        {/* Format info */}
        <div className="bg-muted/40 border border-border rounded-lg px-4 py-3 text-xs text-muted-foreground">
          <strong className="text-foreground">Expected CSV format:</strong> The file should have
          columns in order:{' '}
          <span className="font-mono">
            recordedAt, stepsCount, durationMinutes, accelX, accelY, accelZ, sessionLabel
          </span>
          . The first row is treated as a header and skipped.
        </div>

        {/* Horse Selector */}
        <div className="space-y-1">
          <Label htmlFor="horse-select">
            Select Horse <span className="text-destructive">*</span>
          </Label>
          <select
            id="horse-select"
            value={selectedHorseId}
            onChange={(e) => setSelectedHorseId(e.target.value)}
            className="w-full max-w-xs h-9 rounded-md border border-input bg-background px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">— Choose a horse —</option>
            {horses.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
          {horses.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No horses yet.{' '}
              <Link to="/horses" className="text-primary hover:underline">
                Add one first.
              </Link>
            </p>
          )}
        </div>

        {/* CSV Upload Zone */}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">CSV File Upload</p>
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-xl py-12 cursor-pointer transition-colors',
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50 hover:bg-muted/30'
              )}
            >
              <Upload size={28} className="text-muted-foreground" />
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">
                  Drop a CSV file here, or click to browse
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Accepts .csv files from Metawear MetaMotion S
                </p>
              </div>
              <Button size="sm" variant="outline" type="button">
                Upload CSV
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 border border-border rounded-lg px-4 py-3 bg-muted/30">
                <FileText size={20} className="text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {preview ? `${Math.max(0, preview.length - 1)} data rows detected` : 'Loading…'}
                  </p>
                </div>
                <button
                  onClick={handleCancel}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Preview table */}
              {preview && preview.length > 1 && (
                <div className="border border-border rounded-lg overflow-x-auto">
                  <p className="text-xs font-semibold text-muted-foreground px-3 pt-2 pb-1">
                    Preview — first 10 data rows
                  </p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        {preview[0].map((h, i) => (
                          <th
                            key={i}
                            className="text-left px-3 py-1.5 font-semibold text-muted-foreground whitespace-nowrap"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {preview.slice(1, 11).map((row, i) => (
                        <tr key={i} className="hover:bg-muted/20">
                          {row.map((cell, j) => (
                            <td
                              key={j}
                              className="px-3 py-1.5 text-muted-foreground whitespace-nowrap font-mono"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {importError && (
                <div className="bg-destructive/5 border border-destructive/20 rounded-lg px-4 py-3 text-sm text-destructive">
                  {importError}
                </div>
              )}

              {lastSession && lastSession.status === 'complete' && (
                <div className="border border-border rounded-lg px-4 py-3 bg-muted/30">
                  <p className="text-sm font-semibold text-foreground mb-1">Import complete</p>
                  <p className="text-xs text-muted-foreground">
                    {lastSession.rowsImported} rows imported · {lastSession.rowsFailed} rows failed
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button
                  onClick={handleConfirmImport}
                  disabled={isImporting || !selectedHorseId}
                >
                  {isImporting ? 'Importing…' : 'Confirm Import'}
                </Button>
                <Button variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Manual Entry */}
        <div className="border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => setManualOpen((v) => !v)}
            className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted/30 transition-colors"
          >
            <span>Manual Session Entry</span>
            {manualOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {manualOpen && (
            <div className="px-4 pb-4 pt-2 space-y-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Log a single sensor session manually — useful when file export is unavailable in the
                field.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="m-date">
                    Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="m-date"
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className={cn('h-8 text-sm', manualErrors.date && 'border-destructive')}
                  />
                  {manualErrors.date && (
                    <p className="text-xs text-destructive">{manualErrors.date}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-label">Session Label</Label>
                  <Input
                    id="m-label"
                    value={manualLabel}
                    onChange={(e) => setManualLabel(e.target.value)}
                    placeholder="e.g. Morning walk"
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-steps">
                    Steps <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="m-steps"
                    type="number"
                    min={0}
                    value={manualSteps}
                    onChange={(e) => setManualSteps(e.target.value)}
                    className={cn('h-8 text-sm', manualErrors.steps && 'border-destructive')}
                    placeholder="e.g. 4200"
                  />
                  {manualErrors.steps && (
                    <p className="text-xs text-destructive">{manualErrors.steps}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-duration">
                    Duration (minutes) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="m-duration"
                    type="number"
                    min={0}
                    value={manualDuration}
                    onChange={(e) => setManualDuration(e.target.value)}
                    className={cn('h-8 text-sm', manualErrors.duration && 'border-destructive')}
                    placeholder="e.g. 45"
                  />
                  {manualErrors.duration && (
                    <p className="text-xs text-destructive">{manualErrors.duration}</p>
                  )}
                </div>
              </div>
              {manualErrors.horse && (
                <p className="text-xs text-destructive">{manualErrors.horse}</p>
              )}
              <Button size="sm" onClick={handleManualSubmit}>
                <Plus size={13} className="mr-1.5" /> Add Reading
              </Button>
            </div>
          )}
        </div>

        {/* Import History */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Import History</h2>
          {sortedSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-border rounded-xl">
              <p className="text-sm font-semibold text-foreground mb-1">
                No imports on record yet. Upload a sensor CSV to begin populating horse profiles.
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md">
                Drop a CSV file exported from the MetaMotion S sensor above, select the horse it
                belongs to, and the system will parse and store the step data automatically.
              </p>
            </div>
          ) : (
            <div className="border border-border rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">
                      Horse
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">
                      File
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden md:table-cell">
                      Date
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">
                      Imported
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">
                      Failed
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedSessions.map((session: ImportSession) => {
                    const horse = horses.find((h) => h.id === session.horseId);
                    return (
                      <tr key={session.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-2.5">
                          {horse ? (
                            <Link
                              to={`/horses/${horse.id}`}
                              className="text-primary font-semibold hover:underline text-xs"
                            >
                              {horse.name}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground text-xs">
                              {getHorseName(session.horseId)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground text-xs truncate max-w-[120px] hidden sm:table-cell">
                          {session.fileName}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground text-xs hidden md:table-cell">
                          {new Date(session.createdAt).toLocaleDateString()}
                        </td>
                        <td
                          className="px-4 py-2.5 font-semibold text-xs"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {session.rowsImported}
                        </td>
                        <td
                          className="px-4 py-2.5 text-muted-foreground text-xs hidden sm:table-cell"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {session.rowsFailed}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={
                              session.status === 'complete'
                                ? 'secondary'
                                : session.status === 'failed'
                                ? 'destructive'
                                : 'outline'
                            }
                            className="text-[10px]"
                          >
                            {session.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}