import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface RouteGuardProps {
  children: React.ReactNode;
}

// Public routes — no login required to view
// Keep in sync with routes.tsx public:true entries
const PUBLIC_ROUTES = [
  '/login', '/403', '/404',
  '/',              // redirects to /discover
  '/discover',      // Discover (was /swipe)
  '/swipe',         // legacy redirect
  '/collection',    // Explorer's Journal
  '/recommendations',
  '/missions',
];

function matchPublicRoute(path: string, patterns: string[]) {
  return patterns.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
      return regex.test(path);
    }
    return path === pattern;
  });
}

export function RouteGuard({ children }: RouteGuardProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;

    const isPublic = matchPublicRoute(location.pathname, PUBLIC_ROUTES);

    // Only redirect to login for truly private routes
    if (!user && !isPublic) {
      navigate('/login', { state: { from: location.pathname }, replace: true });
    }

    // Redirect logged-in users away from /login
    if (user && location.pathname === '/login') {
      const from = (location.state as { from?: string })?.from || '/discover';
      navigate(from, { replace: true });
    }
  }, [user, loading, location.pathname, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-xs text-muted-foreground tracking-widest uppercase">DrinkQuest</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
