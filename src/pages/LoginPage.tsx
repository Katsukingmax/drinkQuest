import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Loader2, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Apple logo SVG icon
function AppleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.39.07 2.35.75 3.16.8 1.2-.24 2.35-.93 3.64-.84 1.54.12 2.7.72 3.46 1.83-3.18 1.9-2.43 5.91.44 7.08-.5 1.38-1.17 2.73-2.7 4.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

// Google logo SVG icon
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(null);
  const { signInWithUsername, signUpWithUsername, signInWithGoogle, signInWithApple } = useAuth();
  const navigate = useNavigate();

  const handleSocialLogin = async (provider: 'google' | 'apple') => {
    setSocialLoading(provider);
    try {
      const { error } = provider === 'google'
        ? await signInWithGoogle()
        : await signInWithApple();
      if (error) toast.error(error.message);
      // OAuth redirects — no navigate needed
    } finally {
      setSocialLoading(null);
    }
  };

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) { toast.error('Please fill in all fields'); return; }
    if (!isLogin) {
      if (!age || Number.parseInt(age) < 21) { toast.error('You must be 21 or older'); return; }
      if (!agreedToTerms) { toast.error('Please agree to the Terms of Service'); return; }
    }
    setLoading(true);
    try {
      const { error } = isLogin
        ? await signInWithUsername(username, password)
        : await signUpWithUsername(username, password);
      if (error) { toast.error(error.message); }
      else { toast.success(isLogin ? 'Welcome back' : 'Account created'); navigate('/'); }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">

        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="text-3xl font-semibold tracking-tight text-balance">DrinkQuest</div>
          <p className="text-sm text-muted-foreground">The night, discovered.</p>
        </div>

        {/* Social buttons — primary CTAs */}
        <div className="space-y-3">
          <button
            onClick={() => handleSocialLogin('apple')}
            disabled={!!socialLoading || loading}
            className={cn(
              'w-full flex items-center justify-center gap-3 h-12 rounded-xl border border-border bg-card',
              'text-sm font-medium text-foreground transition-all',
              'hover:bg-muted hover:border-primary/40 disabled:opacity-50'
            )}
          >
            {socialLoading === 'apple'
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <AppleIcon className="h-5 w-5" />}
            <span>Sign in with Apple</span>
          </button>

          <button
            onClick={() => handleSocialLogin('google')}
            disabled={!!socialLoading || loading}
            className={cn(
              'w-full flex items-center justify-center gap-3 h-12 rounded-xl border border-border bg-card',
              'text-sm font-medium text-foreground transition-all',
              'hover:bg-muted hover:border-primary/40 disabled:opacity-50'
            )}
          >
            {socialLoading === 'google'
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <GoogleIcon className="h-4 w-4" />}
            <span>Sign in with Google</span>
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Username / password (collapsed by default) */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowEmailForm((v) => !v)}
            className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', showEmailForm && 'rotate-180')} />
            Continue with username
          </button>

          {showEmailForm && (
            <form onSubmit={handleUsernameSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-sm font-normal">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  className="px-3 h-11 bg-card border-border rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-normal">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="px-3 h-11 bg-card border-border rounded-xl"
                />
              </div>

              {!isLogin && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="age" className="text-sm font-normal">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      placeholder="21"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      disabled={loading}
                      className="px-3 h-11 bg-card border-border rounded-xl"
                    />
                    <p className="text-xs text-muted-foreground">You must be 21 or older</p>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="terms"
                      checked={agreedToTerms}
                      onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                      disabled={loading}
                      className="mt-0.5"
                    />
                    <Label htmlFor="terms" className="text-xs leading-relaxed text-muted-foreground cursor-pointer font-normal">
                      I agree to the Terms of Service and Privacy Policy. DrinkQuest is for adults 21+ and promotes responsible drinking.
                    </Label>
                  </div>
                </>
              )}

              <Button type="submit" className="w-full h-11 font-medium rounded-xl" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLogin ? 'Sign In' : 'Create Account'}
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  disabled={loading}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Guest browse hint */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors"
          >
            Browse as guest →
          </button>
        </div>
      </div>
    </div>
  );
}
