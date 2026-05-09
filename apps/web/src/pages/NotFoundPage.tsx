import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
      <p
        className="text-8xl font-bold mb-2"
        style={{ fontFamily: 'var(--font-mono)', color: 'hsl(var(--primary))' }}
      >
        404
      </p>
      <h1 className="text-2xl font-bold text-foreground mb-2">
        This paddock is empty.
      </h1>
      <p className="text-sm text-muted-foreground max-w-sm mb-8">
        The page you are looking for does not exist — it may have been moved or the URL is incorrect.
      </p>
      <Button onClick={() => navigate('/dashboard')}>
        Go to Dashboard
      </Button>
    </div>
  );
}
