import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { TrendingUp, Compass, BookOpen, Flame } from 'lucide-react';
import type { ExplorerItem } from '@/types/types';
import { cn } from '@/lib/utils';

/* ── Explorer title definitions ── */
interface TitleDef { label: string; icon: string; description: string; check: (items: ExplorerItem[], uniqueRegions: number) => boolean; }

const TITLE_DEFS: TitleDef[] = [
  { label: 'Drink Explorer', icon: '🗺️', description: 'First discovery made', check: (items) => items.length >= 1 },
  { label: 'Whiskey Explorer', icon: '🥃', description: '3+ whiskey expressions discovered', check: (items) => items.filter(i => i.alcohol_type === 'whiskey').length >= 3 },
  { label: 'Cocktail Chronicler', icon: '🍸', description: '3+ cocktail styles discovered', check: (items) => items.filter(i => i.alcohol_type === 'cocktails').length >= 3 },
  { label: 'Sake Pilgrim', icon: '🍶', description: '3+ sake expressions discovered', check: (items) => items.filter(i => i.alcohol_type === 'sake').length >= 3 },
  { label: 'World Traveler', icon: '✈️', description: 'Items from 3+ regions discovered', check: (_, r) => r >= 3 },
  { label: 'Flavor Seeker', icon: '🌶️', description: '5+ different spirit types discovered', check: (items) => new Set(items.map(i => i.alcohol_type)).size >= 5 },
];

export default function ProfilePage() {
  const [stats, setStats] = useState({ totalPosts: 0, totalCards: 0, totalAchievements: 0 });
  const [collectedItems, setCollectedItems] = useState<ExplorerItem[]>([]);
  const { profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { loadStats(); }, [profile]);

  const loadStats = async () => {
    if (!profile) return;

    const [
      { count: postsCount },
      { count: cardsCount },
      { count: achievementsCount },
      { data: collData },
    ] = await Promise.all([
      supabase.from('posts').select('*', { count: 'exact', head: true }).eq('user_id', profile.id),
      supabase.from('user_collections').select('*', { count: 'exact', head: true }).eq('user_id', profile.id),
      supabase.from('user_achievements').select('*', { count: 'exact', head: true }).eq('user_id', profile.id),
      supabase.from('user_collections').select('character_cards:card_id(id, alcohol_type, region)').eq('user_id', profile.id),
    ]);

    setStats({ totalPosts: postsCount || 0, totalCards: cardsCount || 0, totalAchievements: achievementsCount || 0 });

    // Flatten collected cards for title computation
    const items: ExplorerItem[] = [];
    for (const row of collData ?? []) {
      const card = Array.isArray(row.character_cards) ? row.character_cards[0] : row.character_cards;
      if (card) items.push(card as unknown as ExplorerItem);
    }
    setCollectedItems(items);
  };

  if (!profile) return null;

  const xpProgress = (profile.xp % 100);
  const xpForNext = profile.level * 100;

  const uniqueRegions = new Set(collectedItems.map(i => i.region).filter(Boolean)).size;
  const earnedTitles = TITLE_DEFS.filter(t => t.check(collectedItems, uniqueRegions));

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">

        {/* ── Identity card ── */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <Avatar className="h-20 w-20 shrink-0">
                <AvatarFallback className="text-2xl font-semibold bg-primary/10 text-primary">
                  {profile.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 text-center md:text-left space-y-3">
                <div>
                  <h1 className="text-2xl font-semibold">{profile.username}</h1>
                  <p className="text-sm text-muted-foreground">
                    Explorer since {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                </div>

                {/* Explorer titles */}
                {earnedTitles.length > 0 ? (
                  <div className="flex flex-wrap justify-center md:justify-start gap-2">
                    {earnedTitles.map(t => (
                      <span key={t.label} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary">
                        <span>{t.icon}</span>{t.label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Open a Discovery Pack to earn your first Explorer title</p>
                )}

                {/* Stats row */}
                <div className="flex flex-wrap justify-center md:justify-start gap-6 pt-1">
                  {[
                    { value: profile.level, label: 'Level' },
                    { value: profile.xp, label: 'Total XP' },
                    { value: profile.daily_streak, label: 'Day Streak' },
                  ].map(({ value, label }) => (
                    <div key={label} className="text-center">
                      <p className="text-xl font-semibold tabular-nums">{value}</p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── XP Progress ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4" />
              Level Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Level {profile.level}</span>
              <span className="text-muted-foreground">Level {profile.level + 1}</span>
            </div>
            <Progress value={(xpProgress / xpForNext) * 100} className="h-2" />
            <p className="text-xs text-muted-foreground text-right tabular-nums">
              {xpProgress} / {xpForNext} XP
            </p>
          </CardContent>
        </Card>

        {/* ── Stats grid ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: '📝', value: stats.totalPosts, label: 'Posts' },
            { icon: '🗂️', value: stats.totalCards, label: 'Discoveries' },
            { icon: '🏆', value: stats.totalAchievements, label: 'Achievements' },
            { 
              icon: '🥂', 
              value: profile.gacha_pulls ?? 0, 
              label: 'Pours Left',
              isGacha: true
            },
          ].map(({ icon, value, label, isGacha }) => (
            <Card 
              key={label} 
              className={cn("h-full transition-all", isGacha && "cursor-pointer hover:border-primary/50 hover:bg-primary/5")}
              onClick={isGacha ? () => navigate('/gacha') : undefined}
            >
              <CardContent className="pt-5 pb-4 text-center space-y-1">
                <span className="text-2xl">{icon}</span>
                <p className="text-2xl font-semibold tabular-nums">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
                {isGacha && (
                  <p className="text-[10px] text-primary font-medium mt-1 animate-pulse">Open Pack &rarr;</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ── All possible titles ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Compass className="h-4 w-4" />
              Explorer Titles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {TITLE_DEFS.map(t => {
                const earned = t.check(collectedItems, uniqueRegions);
                return (
                  <div key={t.label} className={`flex items-center gap-3 py-3 ${earned ? '' : 'opacity-40'}`}>
                    <span className="text-xl w-7 text-center shrink-0">{t.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{t.label}</p>
                      <p className="text-xs text-muted-foreground">{t.description}</p>
                    </div>
                    {earned ? (
                      <Flame className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

      </div>
    </MainLayout>
  );
}
