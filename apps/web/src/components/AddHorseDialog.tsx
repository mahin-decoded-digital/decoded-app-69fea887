import { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useHorseStore } from '@/stores/useHorseStore';
import { toast } from 'sonner';
import type { Horse } from '@/types';
import { cn } from '@/lib/utils';

interface AddHorseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Horse | null;
  mode?: 'add' | 'edit';
}

const STATUS_OPTIONS: Horse['status'][] = ['active', 'resting', 'injured', 'retired'];

export function AddHorseDialog({ open, onOpenChange, initialData, mode = 'add' }: AddHorseDialogProps) {
  const addHorse = useHorseStore((s) => s.addHorse);
  const updateHorse = useHorseStore((s) => s.updateHorse);

  const [name, setName] = useState(initialData?.name ?? '');
  const [breed, setBreed] = useState(initialData?.breed ?? '');
  const [age, setAge] = useState(initialData?.age?.toString() ?? '');
  const [weightKg, setWeightKg] = useState(initialData?.weightKg?.toString() ?? '');
  const [status, setStatus] = useState<Horse['status']>(initialData?.status ?? 'active');
  const [notes, setNotes] = useState(initialData?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function resetForm() {
    setName(initialData?.name ?? '');
    setBreed(initialData?.breed ?? '');
    setAge(initialData?.age?.toString() ?? '');
    setWeightKg(initialData?.weightKg?.toString() ?? '');
    setStatus(initialData?.status ?? 'active');
    setNotes(initialData?.notes ?? '');
    setErrors({});
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Horse name is required.';
    if (!breed.trim()) errs.breed = 'Breed is required.';
    if (!age || isNaN(Number(age))) errs.age = 'Please enter a valid number.';
    if (!weightKg || isNaN(Number(weightKg))) errs.weightKg = 'Please enter a valid number.';
    return errs;
  }

  function handleSubmit() {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const horseData: Omit<Horse, 'id' | 'createdAt'> = {
      name: name.trim(),
      breed: breed.trim(),
      age: Number(age),
      weightKg: Number(weightKg),
      status,
      notes: notes.trim(),
      profilePhotoUrl: initialData?.profilePhotoUrl ?? null,
      baselineStepsPerDay: initialData?.baselineStepsPerDay ?? null,
    };

    if (mode === 'edit' && initialData) {
      updateHorse(initialData.id, horseData);
      toast.success('Horse profile updated.');
    } else {
      addHorse(horseData);
      toast.success('Horse profile created successfully.');
    }
    onOpenChange(false);
    resetForm();
  }

  function handleOpenChange(val: boolean) {
    if (!val) resetForm();
    onOpenChange(val);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? 'Edit Horse' : 'Add Horse'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1">
            <Label htmlFor="h-name">Horse Name <span className="text-destructive">*</span></Label>
            <Input
              id="h-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={cn(errors.name && 'border-destructive')}
              placeholder="e.g. Thunder"
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="h-breed">Breed <span className="text-destructive">*</span></Label>
            <Input
              id="h-breed"
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              className={cn(errors.breed && 'border-destructive')}
              placeholder="e.g. Thoroughbred"
            />
            {errors.breed && <p className="text-xs text-destructive">{errors.breed}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="h-age">Age (years) <span className="text-destructive">*</span></Label>
              <Input
                id="h-age"
                type="number"
                min={0}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={cn(errors.age && 'border-destructive')}
                placeholder="e.g. 6"
              />
              {errors.age && <p className="text-xs text-destructive">{errors.age}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="h-weight">Weight (kg) <span className="text-destructive">*</span></Label>
              <Input
                id="h-weight"
                type="number"
                min={0}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className={cn(errors.weightKg && 'border-destructive')}
                placeholder="e.g. 520"
              />
              {errors.weightKg && <p className="text-xs text-destructive">{errors.weightKg}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="h-status">Status</Label>
            <select
              id="h-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Horse['status'])}
              className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="h-notes">Notes</Label>
            <Textarea
              id="h-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Optional notes about this horse..."
            />
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" type="button">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit}>
            {mode === 'edit' ? 'Save Horse' : 'Save Horse'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
