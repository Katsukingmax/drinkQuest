import { useEffect, useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { UserMission, UserAchievement } from '@/types/types';
import MainLayout from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Compass, Trophy, Sparkles, CheckCircle2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function MissionsPage() {
  const [missions, setMissions] = useState<UserMission[]>([]);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile, refreshProfile } = useAuth();

  useEffect(() => {
    loadData();
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const today = new Date().toISOString().split('T')[0];

      let { data: userMissions } = await supabase
        .from('user_missions')
        .select('*, missions(*)')
        .eq('user_id', profile.id)
        .eq('reset_date', today);

      // If no missions for today, initialize them
      if (!userMissions || userMissions.length === 0) {
        const { data: allMissions } = await supabase
          .from('missions')
          .select('*')
          .eq('is_daily', true);

        if (allMissions && allMissions.length > 0) {
          const newMissions = allMissions.map(m => ({
            user_id: profile.id,
            mission_id: m.id,
            progress: 0,
            completed: false,
            claimed: false,
            reset_date: today
          }));

          await supabase.from('user_missions').insert(newMissions);

          const { data: refreshedMissions } = await supabase
            .from('user_missions')
            .select('*, missions(*)')
            .eq('user_id', profile.id)
            .eq('reset_date', today);
          
          userMissions = refreshedMissions;
        }
      }

      const { data: achievementsData } = await supabase
        .from('user_achievements')
        .select('*, achievements(*)')
        .eq('user_id', profile.id);

      setMissions(userMissions || []);
      setAchievements(achievementsData || []);
    } catch (error) {
      console.error('Error loading missions:', error);
    } finally {
      setLoading(false);
    }
  };

  const claimReward = async (missionId: string, rewardType: string, rewardAmount: number) => {
    if (!profile) return;

    try {
      if (rewardType === 'gacha_pull') {
        await supabase
          .from('profiles')
          .update({ gacha_pulls: profile.gacha_pulls + rewardAmount })
          .eq('id', profile.id);
      } else if (rewardType === 'xp') {
        await supabase.rpc('award_xp', { user_id: profile.id, amount: rewardAmount });
      }

      const today = new Date().toISOString().split('T')[0];
      await supabase
        .from('user_missions')
        .update({ claimed: true })
        .eq('mission_id', missionId)
        .eq('user_id', profile.id)
        .eq('reset_date', today);

      toast.success('Your discovery has been recognized!');
      loadData();
      refreshProfile();
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(`Failed to claim reward: ${error.message}`);
      }
    }
  };

  const completedCount = missions.filter(m => m.completed).length;
  const progressPercent = missions.length > 0 ? (completedCount / missions.length) * 100 : 0;

  return (
    <MainLayout>
      <div className="max-w-xl mx-auto px-4 py-8 md:py-12 space-y-12">
        {/* ── Header ── */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary">
            <Sparkles className="h-3 w-3" />
            <span className="font-montserrat text-[10px] font-bold tracking-widest uppercase">Tonight's Path</span>
          </div>
          <div>
            <h1 className="font-montserrat text-3xl font-semibold tracking-tight text-foreground">
              Exploration Prompts
            </h1>
            <p className="font-montserrat text-sm text-muted-foreground mt-2 leading-relaxed">
              Ideas to guide your nightlife discovery. Every memory captured brings you closer to becoming a legendary explorer.
            </p>
          </div>

          {/* Overall Progress */}
          <div className="pt-4 space-y-3">
            <div className="flex justify-between items-end">
              <span className="font-montserrat text-xs font-medium text-muted-foreground uppercase tracking-widest">
                Nightly Progress
              </span>
              <span className="font-montserrat text-lg font-semibold text-primary">
                {completedCount} / {missions.length}
              </span>
            </div>
            <Progress value={progressPercent} className="h-1.5 bg-muted/40" />
          </div>
        </div>

        {/* ── Prompts List ── */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 mb-4">
            <Compass className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-montserrat text-sm font-semibold tracking-widest uppercase text-muted-foreground">
              Active Prompts
            </h2>
          </div>

          <div className="space-y-4">
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={i} className="h-24 rounded-2xl bg-muted/20 animate-pulse" />
              ))
            ) : missions.length === 0 ? (
              <div className="text-center py-12 rounded-3xl bg-muted/10 border border-dashed border-border/60">
                <p className="font-montserrat text-sm text-muted-foreground">No prompts for tonight. Enjoy the night!</p>
              </div>
            ) : (
              missions.map((mission) => (
                <div
                  key={mission.id}
                  className={cn(
                    "group relative p-5 rounded-2xl border transition-all duration-300",
                    mission.completed 
                      ? "bg-primary/[0.03] border-primary/30" 
                      : "bg-muted/10 border-border/40 hover:border-border/80"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        {mission.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        ) : (
                          <div className="h-1.5 w-1.5 rounded-full bg-primary/40" />
                        )}
                        <h3 className={cn(
                          "font-montserrat text-base font-semibold transition-colors",
                          mission.completed ? "text-primary" : "text-foreground group-hover:text-primary/80"
                        )}>
                          {mission.missions?.title}
                        </h3>
                      </div>
                      <p className="font-montserrat text-xs text-muted-foreground leading-relaxed pl-6">
                        {mission.missions?.description}
                      </p>
                      
                      {/* Sub-progress or Status */}
                      {!mission.completed && (
                        <div className="pl-6 pt-1 flex items-center gap-3">
                          <Progress 
                            value={(mission.progress / (mission.missions?.target_count || 1)) * 100} 
                            className="h-1 w-20 bg-muted/60" 
                          />
                          <span className="text-[10px] text-muted-foreground/60 tabular-nums">
                            {mission.progress} / {mission.missions?.target_count}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action / Reward */}
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      {mission.completed && !mission.claimed ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            claimReward(
                              mission.mission_id,
                              mission.missions?.reward_type || '',
                              mission.missions?.reward_amount || 0
                            )
                          }
                          className="rounded-full px-4 h-8 text-[10px] font-bold tracking-widest uppercase bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-transform"
                        >
                          Unlock Reward
                        </Button>
                      ) : mission.claimed ? (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-success/10 border border-success/20">
                          <CheckCircle2 className="h-3 w-3 text-success" />
                          <span className="font-montserrat text-[10px] font-bold text-success uppercase tracking-wider">Claimed</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 opacity-40">
                          <Lock className="h-3 w-3" />
                          <span className="font-montserrat text-[10px] font-medium tracking-widest uppercase">
                            {mission.missions?.reward_amount} {mission.missions?.reward_type === 'gacha_pull' ? 'Pours' : 'XP'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ── Achievements ── */}
        <section className="space-y-6 pt-8 border-t border-border/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              <h2 className="font-montserrat text-sm font-semibold tracking-widest uppercase text-foreground">
                Explorer's Legacy
              </h2>
            </div>
            <span className="font-montserrat text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
              {achievements.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {achievements.length === 0 ? (
              <div className="col-span-2 py-12 rounded-3xl border border-dashed border-border/40 flex flex-col items-center justify-center gap-3">
                <Trophy className="h-8 w-8 text-muted/20" />
                <p className="font-montserrat text-xs text-muted-foreground">Your legacy begins with tonight's journey.</p>
              </div>
            ) : (
              achievements.map((achievement) => (
                <div 
                  key={achievement.id}
                  className="group bg-muted/5 border border-border/40 p-4 rounded-2xl hover:bg-muted/10 transition-colors"
                >
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="text-3xl filter grayscale group-hover:grayscale-0 transition-all duration-500 scale-110">
                      {achievement.achievements?.badge_icon || '🏆'}
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-montserrat text-xs font-bold text-foreground">
                        {achievement.achievements?.title}
                      </h3>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">
                        {achievement.achievements?.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ── Footer Link ── */}
        <div className="text-center pt-8">
          <p className="font-montserrat text-[10px] text-muted-foreground/60 uppercase tracking-[0.2em]">
            Exploring since {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'the beginning'}
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
