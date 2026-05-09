import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/useAuthStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = 'This field is required.';
    if (!password) errs.password = 'This field is required.';
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    const result = login(email.trim(), password);
    setLoading(false);
    if (result.ok) {
      navigate('/dashboard');
    } else {
      setFormError('Invalid email or password — please try again.');
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Brand Panel */}
      <div
        className="hidden lg:flex lg:w-[45%] flex-col justify-between p-10 relative overflow-hidden"
        style={{ background: 'hsl(14.2, 90%, 50.6%)' }}
      >
        <div className="relative z-10">
          <img
            src="https://decoded-studios-storage.s3.ap-southeast-2.amazonaws.com/public/logo-gravity-5f7068bb.jpg"
            alt="EquiPulse Logo"
            className="h-12 w-auto object-contain mb-6"
          />
          <h1 className="text-3xl font-bold text-primary-foreground leading-tight mb-3">
            EquiPulse<br />Performance Tracker
          </h1>
          <p className="text-primary-foreground/80 text-base leading-relaxed max-w-xs">
            Monitor horse health and predict performance by analyzing Metawear accelerometer step data against individual and population baselines.
          </p>
        </div>
        <div className="relative z-10">
          <img
            src="https://images.pexels.com/photos/7883333/pexels-photo-7883333.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
            alt="Professional trainer working with horses in a stable"
            crossOrigin="anonymous"
            className="w-full rounded-xl object-cover h-52 opacity-90"
          />
          <p className="text-primary-foreground/60 text-xs mt-4">
            Field-tested by trainers who need answers fast.
          </p>
        </div>
        {/* Decorative ring */}
        <div
          className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full opacity-10"
          style={{ background: 'hsl(278.9, 35%, 48.1%)' }}
        />
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8 text-center">
            <img
              src="https://decoded-studios-storage.s3.ap-southeast-2.amazonaws.com/public/logo-gravity-5f7068bb.jpg"
              alt="EquiPulse Logo"
              className="h-12 w-auto object-contain mx-auto mb-2"
            />
            <p className="text-sm text-muted-foreground">EquiPulse Performance Tracker</p>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-1">Welcome back</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Sign in to your stable dashboard.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(errors.email && 'border-destructive')}
                placeholder="trainer@stables.com"
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn('pr-10', errors.password && 'border-destructive')}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
            </div>

            {formError && (
              <p className="text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-3 py-2">
                {formError}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>

          <p className="text-sm text-center text-muted-foreground mt-5">
            New to EquiPulse?{' '}
            <Link to="/signup" className="text-primary font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
