import { Badge } from '@/components/ui/badge';
import type { Horse } from '@/types';

interface StatusBadgeProps {
  status: Horse['status'];
}

const STATUS_CONFIG: Record<Horse['status'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  active: { label: 'Active', variant: 'default' },
  resting: { label: 'Resting', variant: 'secondary' },
  injured: { label: 'Injured', variant: 'destructive' },
  retired: { label: 'Retired', variant: 'outline' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return <Badge variant={variant}>{label}</Badge>;
}
