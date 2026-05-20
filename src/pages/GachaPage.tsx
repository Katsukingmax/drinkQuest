import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Compass, BookOpen, Star, Zap, Wine } from 'lucide-react';
import { toast } from 'sonner';
import type { Rarity } from '@/types/types';
import { RARITY_TO_TIER } from '@/types/types';

/* ── types ── */
interface PackResult {
  reward_type: 'card' | 'xp';
  rarity: Rarity;
  card_id?: string;
  card_name?: string;
  card_image_url?: string;
  card_alcohol_type?: string;
  card_description?: string;
  display_name?: string;
  xp_amount?: number;
}

interface HistoryRow {
  id: string;
  reward_type: string;
  rarity: string;
  created_at: string;
  character_cards?: { name: string; display_name: string | null; image_url: string }[] | { name: string; display_name: string | null; image_url: string } | null;
}

/* ── tier visual config ── */
type Tier = 'Familiar' | 'Notable' | 'Celebrated' | 'Iconic';

const TIER_CONFIG: Record<Tier, {
  borderClass: string;
  bgClass: string;
  glowClass: string;
  textClass: string;
  dotColor: string;
  orbColor: string;
  labelStyle: React.CSSProperties;
}> = {
  Iconic: {
    borderClass: 'border-tier-iconic',
    bgClass: 'bg-tier-iconic',
    glowClass: 'glow-iconic',
    textClass: 'tier-iconic',
    dotColor: '#f59e0b',
    orbColor: 'hsl(38 90% 58%)',
    labelStyle: { background: 'linear-gradient(135deg, hsl(38 90% 62%), hsl(28 80% 50%))', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  },
  Celebrated: {
    borderClass: 'border-tier-celebrated',
    bgClass: 'bg-tier-celebrated',
    glowClass: 'glow-celebrated',
    textClass: 'tier-celebrated',
    dotColor: '#a855f7',
    orbColor: 'hsl(270 55% 62%)',
    labelStyle: {},
  },
  Notable: {
    borderClass: 'border-tier-notable',
    bgClass: 'bg-tier-notable',
    glowClass: 'glow-notable',
    textClass: 'tier-notable',
    dotColor: '#22d3ee',
    orbColor: 'hsl(185 60% 48%)',
    labelStyle: {},
  },
  Familiar: {
    borderClass: 'border-border',
    bgClass: '',
    glowClass: '',
    textClass: 'tier-familiar',
    dotColor: '#6b7280',
    orbColor: 'hsl(222 10% 40%)',
    labelStyle: {},
  },
};

/* ── TierBadge ── */
function TierBadge({ rarity }: { rarity: Rarity }) {
  const tier = RARITY_TO_TIER[rarity] ?? 'Familiar';
  const cfg = TIER_CONFIG[tier];
  const dots = { Iconic: 4, Celebrated: 3, Notable: 2, Familiar: 1 }[tier];
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-xs">
      <span className="flex gap-0.5">
        {Array.from({ length: dots }).map((_, i) => (
          <span key={i} className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
        ))}
      </span>
      <span className={cfg.textClass} style={cfg.labelStyle}>{tier}</span>
    </span>
  );
}

/* ── Single result card ── */
function ResultCard({ result, compact = false }: { result: PackResult; compact?: boolean }) {
  const tier = RARITY_TO_TIER[result.rarity] ?? 'Familiar';
  const cfg = TIER_CONFIG[tier];
  const label = result.display_name || result.card_name;

  if (compact) {
    return (
      <div className={`rounded-xl border-2 overflow-hidden ${cfg.borderClass} ${cfg.bgClass} ${cfg.glowClass} flex flex-col`}>
        {result.reward_type === 'card' && result.card_image_url ? (
          <img src={result.card_image_url} alt={label} className="w-full aspect-[3/4] object-cover" />
        ) : (
          <div className="w-full aspect-[3/4] flex items-center justify-center bg-muted/40">
            <Zap className={`h-6 w-6 ${cfg.textClass}`} />
          </div>
        )}
        <div className="px-1.5 py-2 space-y-1 text-center">
          <TierBadge rarity={result.rarity} />
          <p className="text-[10px] font-medium truncate w-full">
            {result.reward_type === 'card' ? (label ?? '—') : `+${result.xp_amount} XP`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border-2 ${cfg.borderClass} ${cfg.bgClass} ${cfg.glowClass} flex flex-col items-center gap-4 p-6`}>
      {result.reward_type === 'card' && result.card_image_url ? (
        <div className="w-44 h-60 rounded-xl overflow-hidden shadow-lg">
          <img src={result.card_image_url} alt={label} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-44 h-60 rounded-xl flex flex-col items-center justify-center gap-3 bg-muted/60">
          <Zap className={`h-14 w-14 ${cfg.textClass}`} />
          <span className={`text-3xl font-bold ${cfg.textClass}`} style={cfg.labelStyle}>+{result.xp_amount}</span>
          <span className="text-sm font-medium text-muted-foreground">XP Bonus</span>
        </div>
      )}
      <div className="text-center space-y-2">
        <TierBadge rarity={result.rarity} />
        <h3 className="text-lg font-semibold text-balance">
          {result.reward_type === 'card' ? (label ?? '—') : `+${result.xp_amount} XP Reward`}
        </h3>
        {result.card_alcohol_type && (
          <p className="text-xs text-muted-foreground capitalize tracking-wide">{result.card_alcohol_type}</p>
        )}
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function GachaPage() {
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'reveal'>('idle');
  const [results, setResults] = useState<PackResult[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { loadHistory(); }, [profile]);
  useEffect(() => () => { if (spinTimerRef.current) clearTimeout(spinTimerRef.current); }, []);

  const loadHistory = async () => {
    if (!profile) return;
    setHistoryLoading(true);
    const { data } = await supabase
      .from('gacha_history')
      .select('id, reward_type, rarity, created_at, character_cards:reward_id(name, display_name, image_url)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(20);
    setHistory((data ?? []) as unknown as HistoryRow[]);
    setHistoryLoading(false);
  };

  const runPulls = async (count: number) => {
    if (!profile) return;
    if ((profile.gacha_pulls ?? 0) < count) {
      toast.error(`You need ${count} pour${count > 1 ? 's' : ''} (current: ${profile.gacha_pulls ?? 0})`);
      return;
    }

    setPhase('spinning');
    setResults([]);
    setShowModal(false);

    const collected: PackResult[] = [];
    let failed = false;

    for (let i = 0; i < count; i++) {
      const { data, error } = await supabase.rpc('perform_single_gacha', { p_user_id: profile.id });
      if (error) {
        const msg = await (error as unknown as { context?: { text?: () => Promise<string> } })?.context?.text?.().catch(() => null) ?? error.message;
        toast.error(`Discovery failed: ${msg}`);
        failed = true;
        break;
      }
      if (data) collected.push(data as PackResult);
    }

    if (!failed && collected.length > 0) {
      setResults(collected);
      spinTimerRef.current = setTimeout(() => {
        setPhase('reveal');
        setShowModal(true);
        refreshProfile();
        loadHistory();
      }, 1600);
    } else {
      setPhase('idle');
    }
  };

  const closeModal = () => { setShowModal(false); setPhase('idle'); };

  const pulls = profile?.gacha_pulls ?? 0;
  const isSpinning = phase === 'spinning';

  return (
    <MainLayout>
      <div className="max-w-xl mx-auto p-4 md:p-8 space-y-8">

        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Compass className="h-5 w-5 text-primary" />
              <h1 className="text-2xl md:text-3xl font-semibold">Discovery Pack</h1>
            </div>
            <p className="text-sm text-muted-foreground">Uncover rare drinks, scenes, and stories</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/collection')} className="shrink-0">
            <BookOpen className="h-4 w-4 mr-1.5" />
            My Journal
          </Button>
        </div>

        {/* ── Pack card ── */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-8">

          {/* Pours counter */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Available Pours</span>
            <span className="text-3xl font-semibold tabular-nums text-foreground">{pulls}</span>
          </div>

          {/* Animated orb */}
          <div className="flex justify-center py-4">
            <div className="relative w-36 h-36">
              {/* outer pulse rings */}
              {isSpinning && (
                <>
                  <span className="absolute inset-0 rounded-full animate-pulse-ring border border-primary opacity-40" style={{ animationDelay: '0ms' }} />
                  <span className="absolute inset-0 rounded-full animate-pulse-ring border border-primary opacity-30" style={{ animationDelay: '400ms' }} />
                </>
              )}
              {/* orb */}
              <div className={`w-full h-full rounded-full border-2 flex items-center justify-center transition-all duration-500
                ${isSpinning
                  ? 'border-primary bg-primary/10 animate-spin-slow'
                  : 'border-border bg-muted/40'
                }`}
              >
                <Wine className={`h-14 w-14 transition-colors duration-300 ${isSpinning ? 'text-primary' : 'text-muted-foreground/60'}`} />
              </div>
            </div>
          </div>

          {/* Pour buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              size="lg"
              onClick={() => runPulls(1)}
              disabled={isSpinning || pulls < 1}
              className="h-16 flex-col gap-0.5"
            >
              <span className="text-base font-semibold">1 Pour</span>
              <span className="text-xs opacity-70 font-normal">1 pour consumed</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => runPulls(10)}
              disabled={isSpinning || pulls < 10}
              className="relative h-16 flex-col gap-0.5"
            >
              <span className="text-base font-semibold">10 Pours</span>
              <span className="text-xs opacity-70 font-normal">10 pours consumed</span>
              <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                Best Value
              </span>
            </Button>
          </div>

          {/* How to earn */}
          <div className="pt-2 border-t space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">How to Earn Pours</p>
            <ul className="text-sm text-muted-foreground space-y-2">
              {[
                ['Daily login', '1 pour'],
                ['Complete a daily mission', '1–3 pours'],
                ['Record a rest day', '1 pour'],
                ['Level up', '2–5 pours'],
              ].map(([action, reward]) => (
                <li key={action} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2"><Star className="h-3.5 w-3.5 shrink-0 text-primary/60" />{action}</span>
                  <span className="font-medium text-foreground">{reward}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ── History ── */}
        <div className="space-y-4">
          <h2 className="text-base font-medium text-muted-foreground uppercase tracking-wider">Recent Discoveries</h2>
          {historyLoading ? (
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Compass className="h-8 w-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No discoveries yet — open your first pack</p>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {history.map((row) => {
                const rarity = (row.rarity ?? 'Common') as Rarity;
                const tier = RARITY_TO_TIER[rarity] ?? 'Familiar';
                const cfg = TIER_CONFIG[tier];
                const card = Array.isArray(row.character_cards) ? row.character_cards[0] : row.character_cards;
                const displayLabel = card?.display_name || card?.name;
                return (
                  <div key={row.id} className={`rounded-xl border overflow-hidden ${cfg.borderClass}`}>
                    {card?.image_url ? (
                      <img src={card.image_url} alt={displayLabel ?? 'Discovery'} className="w-full aspect-[3/4] object-cover" />
                    ) : (
                      <div className="w-full aspect-[3/4] flex items-center justify-center bg-muted/40">
                        <Zap className={`h-5 w-5 ${cfg.textClass}`} />
                      </div>
                    )}
                    <div className="px-1.5 py-1.5 text-center">
                      <span className={`text-[10px] font-semibold ${cfg.textClass}`} style={cfg.labelStyle}>{tier}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Result modal ── */}
      <Dialog open={showModal} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto p-0">
          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-balance">
                {results.length === 1 ? 'Discovery' : `${results.length} Discoveries`}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">Added to your Explorer's Journal</p>
            </div>

            {results.length === 1 ? (
              <div className="flex justify-center animate-fade-in-up">
                <ResultCard result={results[0]} />
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {results.map((r, i) => (
                  <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                    <ResultCard result={r} compact />
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={closeModal} className="flex-1">
                Continue
              </Button>
              <Button onClick={() => { closeModal(); navigate('/collection'); }} className="flex-1">
                <BookOpen className="h-4 w-4 mr-1.5" />
                View Journal
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
