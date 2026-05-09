import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/useAuthStore';
import { cn } from '@/lib/utils';

export default function SignupPage() {
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'This field is required.';
    if (!email.trim()) errs.email = 'This field is required.';
    if (!password) errs.password = 'This field is required.';
    if (password && password.length < 6) errs.password = 'Password must be at least 6 characters.';
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    const result = register(email.trim(), password, name.trim());
    setLoading(false);
    if (result.ok) {
      navigate('/dashboard');
    } else {
      setErrors({ email: 'An account with this email already exists.' });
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
            Start tracking your horses today. Import Metawear sensor data, build baselines, and get automated health alerts — all in one place.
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
            Trusted by equine health professionals.
          </p>
        </div>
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

          <h2 className="text-2xl font-bold text-foreground mb-1">Create your account</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Set up your stable and start monitoring in minutes.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={cn(errors.name && 'border-destructive')}
                placeholder="Alex Johnson"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>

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
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn('pr-10', errors.password && 'border-destructive')}
                  placeholder="At least 6 characters"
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

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating account…' : 'Create Account'}
            </Button>
          </form>

          <p className="text-sm text-center text-muted-foreground mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-medium hover:underline">
              Sign in instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
