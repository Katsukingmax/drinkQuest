import { ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { PlusCircle, BookOpen, Compass, User, Target, MapPin, Settings, Menu, LogOut, Telescope, Wine } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { key: 'nav.discover',        path: '/discover',       icon: Telescope },
  { key: 'nav.create',          path: '/create',         icon: PlusCircle },
  { key: 'nav.collection',      path: '/collection',     icon: BookOpen },
  { key: 'nav.gacha',           path: '/gacha',          icon: Wine },
  { key: 'nav.missions',        path: '/missions',       icon: Target },
  { key: 'nav.recommendations', path: '/recommendations',icon: MapPin },
  { key: 'nav.profile',         path: '/profile',        icon: User },
  { key: 'nav.settings',        path: '/settings',       icon: Settings },
];

/* ── Shared sidebar content ── */
function SidebarContent({ onNav }: { onNav?: () => void }) {
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-sidebar-primary shrink-0" />
          <span className="text-base font-semibold tracking-tight text-sidebar-foreground">DrinkQuest</span>
        </div>
        {profile && (
          <div className="mt-4 space-y-0.5">
            <p className="text-sm font-medium text-sidebar-foreground truncate">{profile.username}</p>
            <p className="text-xs text-sidebar-foreground/55 tabular-nums">
              Lv.{profile.level} · {profile.xp} XP
            </p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path ||
          (item.path === '/discover' && location.pathname === '/swipe');
          return (
            <Link key={item.path} to={item.path} onClick={onNav}>
              <Button
                variant="ghost"
                className={`w-full justify-start gap-3 h-9 text-sm font-normal
                  text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
                  ${isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : ''}`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-sidebar-primary' : ''}`} />
                {t(item.key)}
              </Button>
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="p-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 h-9 text-sm font-normal text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={async () => { await signOut(); onNav?.(); }}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {t('nav.signout')}
        </Button>
      </div>
    </div>
  );
}

export default function MainLayout({ children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r border-sidebar-border bg-sidebar">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-30">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-60 p-0 bg-sidebar border-sidebar-border">
              <SidebarContent onNav={() => setMobileMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" />
            <span className="text-base font-semibold tracking-tight">DrinkQuest</span>
          </div>

          <div className="w-10 shrink-0" />
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
