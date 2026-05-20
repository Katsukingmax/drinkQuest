import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogOut, User, Bell, Shield, Languages, Wine, Sparkles, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage, type Lang } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

const LANGUAGES: { code: Lang; label: string; native: string; flag: string }[] = [
  { code: 'en', label: 'English', native: 'English', flag: '🇺🇸' },
  { code: 'ja', label: 'Japanese', native: '日本語', flag: '🇯🇵' },
];

export default function SettingsPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { lang, setLang, t } = useLanguage();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  const handleLangChange = async (code: Lang) => {
    await setLang(code);
    toast.success(t('settings.saved'));
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold mb-1 text-balance">{t('settings.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('settings.subtitle')}</p>
        </div>

        {/* Account */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              {t('settings.account')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{t('settings.username')}</p>
                <p className="text-sm text-muted-foreground">{profile?.username}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{t('settings.role')}</p>
                <p className="text-sm text-muted-foreground capitalize">{profile?.role}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Language */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Languages className="h-4 w-4 text-primary" />
              {t('settings.language')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{t('settings.language.subtitle')}</p>
            <div className="grid grid-cols-2 gap-3">
              {LANGUAGES.map((lng) => (
                <button
                  key={lng.code}
                  onClick={() => handleLangChange(lng.code)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border p-4 text-left transition-all',
                    lang === lng.code
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  )}
                >
                  <span className="text-2xl shrink-0">{lng.flag}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight">{lng.native}</p>
                    <p className="text-xs text-muted-foreground">{lng.label}</p>
                  </div>
                  {lang === lng.code && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-primary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-primary" />
              {t('settings.notifications')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t('settings.notifications.soon')}</p>
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-primary" />
              {t('settings.privacy')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t('settings.privacy.soon')}</p>
          </CardContent>
        </Card>

        {/* Palate / Taste Profile */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Taste Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Calibrate your palate so DrinkQuest can recommend drinks and bars you will love.
            </p>
            <Button
              variant="outline"
              className="w-full justify-between h-11"
              onClick={() => navigate('/preferences')}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                Calibrate My Palate
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </Button>
          </CardContent>
        </Card>

        {/* Responsible Drinking */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wine className="h-4 w-4 text-primary" />
              {t('settings.responsible')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{t('settings.responsible.desc')}</p>
            <ul className="text-sm text-muted-foreground space-y-1.5 list-disc list-inside">
              <li>{t('settings.responsible.1')}</li>
              <li>{t('settings.responsible.2')}</li>
              <li>{t('settings.responsible.3')}</li>
              <li>{t('settings.responsible.4')}</li>
            </ul>
          </CardContent>
        </Card>

        <Button variant="destructive" onClick={handleSignOut} className="w-full h-11">
          <LogOut className="mr-2 h-4 w-4" />
          {t('settings.signout')}
        </Button>
      </div>
    </MainLayout>
  );
}
