import { Badge } from '@/components/ui/badge';
import type { Alert } from '@/types';

interface SeverityBadgeProps {
  severity: Alert['severity'];
}

const CONFIG: Record<Alert['severity'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  high: { label: 'High', variant: 'destructive' },
  medium: { label: 'Medium', variant: 'default' },
  low: { label: 'Low', variant: 'secondary' },
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const { label, variant } = CONFIG[severity];
  return <Badge variant={variant}>{label}</Badge>;
}
