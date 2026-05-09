import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useHorseStore } from '@/stores/useHorseStore';
import { useSensorStore } from '@/stores/useSensorStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { toast } from 'sonner';
import type { Horse } from '@/types';

interface DeleteHorseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  horse: Horse | null;
  onDeleted?: () => void;
}

export function DeleteHorseDialog({ open, onOpenChange, horse, onDeleted }: DeleteHorseDialogProps) {
  const deleteHorse = useHorseStore((s) => s.deleteHorse);
  const deleteReadingsForHorse = useSensorStore((s) => s.deleteReadingsForHorse);
  const deleteAlertsForHorse = useAlertStore((s) => s.deleteAlertsForHorse);

  function handleDelete() {
    if (!horse) return;
    deleteReadingsForHorse(horse.id);
    deleteAlertsForHorse(horse.id);
    deleteHorse(horse.id);
    toast.success(`${horse.name} and all associated data have been removed.`);
    onOpenChange(false);
    onDeleted?.();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {horse?.name ?? 'this horse'}?</DialogTitle>
        </DialogHeader>
        <div className="py-2 text-sm text-muted-foreground space-y-2">
          <p>
            This will permanently remove <strong className="text-foreground">{horse?.name}</strong> and
            all associated sensor readings and health alerts.
          </p>
          <p className="font-medium text-destructive">This action cannot be undone.</p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" onClick={handleDelete}>
            Yes, delete forever
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
