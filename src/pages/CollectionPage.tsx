import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { ExplorerItem, Rarity, Post, DrinkCategory } from '@/types/types';
import { RARITY_TO_TIER, DRINK_CATEGORIES } from '@/types/types';
import MainLayout from '@/components/layouts/MainLayout';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { MapPin, Compass, Wine, Globe, Flame, User, Lock, X, BookOpen, Heart, ListPlus, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoginPromptModal } from '@/components/common/LoginPromptModal';

/* ── tier config ── */
type Tier = 'Familiar' | 'Notable' | 'Celebrated' | 'Iconic';

const TIER_CONFIG: Record<Tier, {
  borderClass: string;
  bgClass: string;
  glowClass: string;
  textClass: string;
  dotColor: string;
  labelStyle: React.CSSProperties;
}> = {
  Iconic: {
    borderClass: 'border-tier-iconic',
    bgClass: 'bg-tier-iconic',
    glowClass: 'glow-iconic',
    textClass: 'tier-iconic',
    dotColor: '#f59e0b',
    labelStyle: { background: 'linear-gradient(135deg, hsl(38 90% 62%), hsl(28 80% 50%))', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  },
  Celebrated: {
    borderClass: 'border-tier-celebrated',
    bgClass: 'bg-tier-celebrated',
    glowClass: 'glow-celebrated',
    textClass: 'tier-celebrated',
    dotColor: '#a855f7',
    labelStyle: {},
  },
  Notable: {
    borderClass: 'border-tier-notable',
    bgClass: 'bg-tier-notable',
    glowClass: 'glow-notable',
    textClass: 'tier-notable',
    dotColor: '#22d3ee',
    labelStyle: {},
  },
  Familiar: {
    borderClass: 'border-border',
    bgClass: '',
    glowClass: '',
    textClass: 'tier-familiar',
    dotColor: '#6b7280',
    labelStyle: {},
  },
};

/* ── Explorer titles ── */
interface TitleBadge { label: string; description: string; icon: string; earned: boolean; }

function computeTitles(collected: Map<string, CollectedItem>): TitleBadge[] {
  const whiskey = [...collected.values()].filter((c) => c.alcohol_type === 'whiskey').length;
  const cocktails = [...collected.values()].filter((c) => c.alcohol_type === 'cocktails').length;
  const sake = [...collected.values()].filter((c) => c.alcohol_type === 'sake').length;
  const uniqueRegions = new Set([...collected.values()].map((c) => c.region).filter(Boolean)).size;
  return [
    { label: 'Whiskey Explorer', description: 'Discovered 3+ whiskey expressions', icon: '🥃', earned: whiskey >= 3 },
    { label: 'Cocktail Chronicler', description: 'Discovered 3+ cocktail styles', icon: '🍸', earned: cocktails >= 3 },
    { label: 'Sake Pilgrim', description: 'Discovered 3+ sake expressions', icon: '🍶', earned: sake >= 3 },
    { label: 'World Traveler', description: 'Explored 3+ regions', icon: '✈️', earned: uniqueRegions >= 3 },
    { label: 'Drink Explorer', description: 'Discovered your first item', icon: '🗺️', earned: collected.size >= 1 },
  ];
}

interface CollectedItem extends ExplorerItem { collected_count: number; latest_acquired: string | null; }

/* ── WantToTry type ── */
interface WantToTryItem {
  id: string;
  drink_name: string;
  category: string | null;
  notes: string | null;
  created_at: string;
}

/* ── Tab type ── */
type JournalTab = 'logged' | 'saved' | 'want';

/* ── TierBadge ── */
function TierBadge({ rarity, size = 'sm' }: { rarity: Rarity; size?: 'xs' | 'sm' }) {
  const tier = RARITY_TO_TIER[rarity] ?? 'Familiar';
  const cfg = TIER_CONFIG[tier];
  const dots = { Iconic: 4, Celebrated: 3, Notable: 2, Familiar: 1 }[tier];
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tracking-wide ${size === 'xs' ? 'text-[10px]' : 'text-xs'}`}>
      <span className="flex gap-0.5">
        {Array.from({ length: dots }).map((_, i) => (
          <span key={i} className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
        ))}
      </span>
      <span className={cfg.textClass} style={cfg.labelStyle}>{tier}</span>
    </span>
  );
}

/* ── CategoryMastery bar ── */
function CategoryMastery({ label, owned, total, icon: Icon }: { label: string; owned: number; total: number; icon: React.ElementType }) {
  const pct = total > 0 ? (owned / total) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Icon className="h-3.5 w-3.5 shrink-0" />
          {label}
        </span>
        <span className="text-xs font-medium tabular-nums text-foreground">{owned}/{total}</span>
      </div>
      <Progress value={pct} className="h-1" />
    </div>
  );
}

/* ── Stamp item (grid cell) ── */
function StampItem({ item, isOwned, collected, onClick }: {
  item: ExplorerItem;
  isOwned: boolean;
  collected?: CollectedItem;
  onClick: () => void;
}) {
  const tier = RARITY_TO_TIER[item.rarity as Rarity] ?? 'Familiar';
  const cfg = TIER_CONFIG[tier];
  const displayName = item.display_name || item.name;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative rounded-xl overflow-hidden text-left transition-all duration-200
        hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring
        border-2 ${isOwned ? `${cfg.borderClass} ${cfg.glowClass}` : 'border-border opacity-40'}`}
    >
      <div className="aspect-[3/4] relative overflow-hidden bg-muted">
        {isOwned ? (
          <>
            <img
              src={item.image_url}
              alt={displayName}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            {(collected?.collected_count ?? 0) > 1 && (
              <span className="absolute top-1.5 right-1.5 bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                x{collected!.collected_count}
              </span>
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-muted/80">
            <div className="w-10 h-10 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center">
              <Lock className="h-4 w-4 text-muted-foreground/40" />
            </div>
          </div>
        )}
      </div>
      <div className="p-2 space-y-1">
        <p className="text-xs font-medium leading-tight truncate">
          {isOwned ? displayName : '???'}
        </p>
        {isOwned && <TierBadge rarity={item.rarity as Rarity} size="xs" />}
      </div>
    </button>
  );
}

/* ── Post card (Saved + Logged) ── */
function PostCard({ post, onUnsave }: { post: Post & { profiles?: { username: string } | null }; onUnsave?: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden group h-full flex flex-col">
      <div className="aspect-square relative overflow-hidden bg-muted">
        <img
          src={post.image_url}
          alt={post.drink_name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <div className="absolute bottom-2 left-2 right-2">
          <p className="text-white text-sm font-semibold leading-tight truncate">{post.drink_name}</p>
          <p className="text-white/70 text-xs truncate">{post.category}</p>
        </div>
        {onUnsave && (
          <button
            type="button"
            onClick={onUnsave}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/70 transition-colors"
            title="Remove from saved"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {post.taste_tags && post.taste_tags.length > 0 && (
        <div className="px-3 py-2 flex flex-wrap gap-1">
          {post.taste_tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── WantToTry card ── */
function WantToTryCard({ item, onDelete }: { item: WantToTryItem; onDelete: () => void }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-tight">{item.drink_name}</p>
        {item.category && <p className="text-xs text-muted-foreground mt-0.5">{item.category}</p>}
        {item.notes && <p className="text-xs text-muted-foreground/70 mt-1 leading-relaxed line-clamp-2">{item.notes}</p>}
      </div>
      <button
        type="button"
        onClick={onDelete}
        className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/* ── main page ── */
export default function CollectionPage() {
  const [activeTab, setActiveTab] = useState<JournalTab>('logged');
  const navigate = useNavigate();

  // ── Collection (gacha items) ──
  const [allItems, setAllItems] = useState<ExplorerItem[]>([]);
  const [collectedMap, setCollectedMap] = useState<Map<string, CollectedItem>>(new Map());
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterOwned, setFilterOwned] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<ExplorerItem | null>(null);
  const [collectionLoading, setCollectionLoading] = useState(true);

  // ── Logged Drinks (own posts) ──
  const [loggedPosts, setLoggedPosts] = useState<Post[]>([]);
  const [loggedLoading, setLoggedLoading] = useState(false);
  const [loggedLoaded, setLoggedLoaded] = useState(false);

  // ── Saved ──
  const [savedPosts, setSavedPosts] = useState<(Post & { save_id: string; profiles?: { username: string } | null })[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedLoaded, setSavedLoaded] = useState(false);

  // ── Want to Try ──
  const [wantItems, setWantItems] = useState<WantToTryItem[]>([]);
  const [wantLoading, setWantLoading] = useState(false);
  const [wantLoaded, setWantLoaded] = useState(false);
  const [showAddWant, setShowAddWant] = useState(false);
  const [wantName, setWantName] = useState('');
  const [wantCategory, setWantCategory] = useState<DrinkCategory | ''>('');
  const [wantNotes, setWantNotes] = useState('');
  const [wantSubmitting, setWantSubmitting] = useState(false);

  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const { profile } = useAuth();

  useEffect(() => { loadCollectionData(); }, [profile]);

  useEffect(() => {
    if (!profile) return;
    if (activeTab === 'logged' && !loggedLoaded) loadLoggedPosts();
    if (activeTab === 'saved' && !savedLoaded) loadSavedPosts();
    if (activeTab === 'want' && !wantLoaded) loadWantToTry();
  }, [activeTab, profile]);

  const loadCollectionData = async () => {
    if (!profile) return;
    setCollectionLoading(true);
    const [{ data: itemsData }, { data: collData }] = await Promise.all([
      supabase.from('character_cards').select('*').order('rarity').order('name'),
      supabase.from('user_collections').select('card_id, acquired_at').eq('user_id', profile.id).order('acquired_at', { ascending: false }),
    ]);
    const items = (itemsData ?? []) as ExplorerItem[];
    setAllItems(items);
    const map = new Map<string, CollectedItem>();
    for (const row of collData ?? []) {
      const card = items.find((c) => c.id === row.card_id);
      if (!card) continue;
      if (map.has(row.card_id)) {
        map.get(row.card_id)!.collected_count += 1;
      } else {
        map.set(row.card_id, { ...card, collected_count: 1, latest_acquired: row.acquired_at });
      }
    }
    setCollectedMap(map);
    setCollectionLoading(false);
  };

  const loadLoggedPosts = async () => {
    if (!profile) return;
    setLoggedLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error) setLoggedPosts((data ?? []) as Post[]);
    setLoggedLoading(false);
    setLoggedLoaded(true);
  };

  const loadSavedPosts = async () => {
    if (!profile) return;
    setSavedLoading(true);
    const { data, error } = await supabase
      .from('saved_posts')
      .select('id, post_id, posts!post_id(*, profiles:user_id(username))')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error && data) {
      const items = data
        .filter((row: Record<string, unknown>) => row.posts)
        .map((row: Record<string, unknown>) => {
          const post = row.posts as unknown as Post & { profiles?: { username: string } | null };
          return { ...post, save_id: row.id as string };
        });
      setSavedPosts(items);
    }
    setSavedLoading(false);
    setSavedLoaded(true);
  };

  const loadWantToTry = async () => {
    if (!profile) return;
    setWantLoading(true);
    const { data, error } = await supabase
      .from('want_to_try')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error) setWantItems((data ?? []) as WantToTryItem[]);
    setWantLoading(false);
    setWantLoaded(true);
  };

  const handleUnsave = async (saveId: string) => {
    if (!profile) return;
    await supabase.from('saved_posts').delete().eq('id', saveId);
    setSavedPosts((prev) => prev.filter((p) => p.save_id !== saveId));
  };

  const handleAddWant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) { setLoginPromptOpen(true); return; }
    if (!wantName.trim()) return;
    setWantSubmitting(true);
    const { data, error } = await supabase
      .from('want_to_try')
      .insert({ user_id: profile.id, drink_name: wantName.trim(), category: wantCategory || null, notes: wantNotes.trim() || null })
      .select()
      .maybeSingle();
    if (error) { toast.error('Could not add item'); }
    else if (data) {
      setWantItems((prev) => [data as WantToTryItem, ...prev]);
      setWantName(''); setWantCategory(''); setWantNotes('');
      setShowAddWant(false);
      toast.success('Added to Want to Try');
    }
    setWantSubmitting(false);
  };

  const handleDeleteWant = async (id: string) => {
    if (!profile) return;
    await supabase.from('want_to_try').delete().eq('id', id);
    setWantItems((prev) => prev.filter((w) => w.id !== id));
  };

  const totalItems = allItems.length;
  const uniqueOwned = collectedMap.size;
  const progressPct = totalItems > 0 ? (uniqueOwned / totalItems) * 100 : 0;
  const titles = computeTitles(collectedMap);
  const earnedTitles = titles.filter((t) => t.earned);

  const masteryCats: Array<{ key: string; label: string; icon: React.ElementType }> = [
    { key: 'whiskey', label: 'Whiskey', icon: Wine },
    { key: 'bourbon', label: 'Bourbon', icon: Wine },
    { key: 'beer', label: 'Beer', icon: Wine },
    { key: 'wine', label: 'Wine', icon: Wine },
    { key: 'cocktails', label: 'Cocktails', icon: Flame },
    { key: 'sake', label: 'Sake', icon: Wine },
    { key: 'vodka', label: 'Vodka', icon: Wine },
    { key: 'rum', label: 'Rum', icon: Wine },
    { key: 'tequila', label: 'Tequila', icon: Wine },
    { key: 'gin', label: 'Gin', icon: Wine },
  ];

  const filteredItems = allItems.filter((item) => {
    if (filterCategory !== 'all' && item.alcohol_type !== filterCategory && item.card_category !== filterCategory) return false;
    const owned = collectedMap.has(item.id);
    if (filterOwned === 'owned' && !owned) return false;
    if (filterOwned === 'undiscovered' && owned) return false;
    return true;
  });

  const selectedCollected = selectedItem ? collectedMap.get(selectedItem.id) : null;
  const isSelectedOwned = selectedItem ? collectedMap.has(selectedItem.id) : false;

  const TABS: { key: JournalTab; label: string; icon: React.ElementType }[] = [
    { key: 'logged', label: 'Logged Drinks', icon: BookOpen },
    { key: 'saved',  label: 'Saved',         icon: Heart },
    { key: 'want',   label: 'Want to Try',   icon: ListPlus },
  ];

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-8">

        {/* ── Header ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 mb-1">
              <Compass className="h-5 w-5 text-primary" />
              <h1 className="text-2xl md:text-3xl font-semibold text-balance">Explorer's Journal</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              {uniqueOwned} discoveries · {progressPct.toFixed(0)}% of the world explored
            </p>
          </div>
          
          <Button 
            onClick={() => navigate('/gacha')}
            className="rounded-full px-6 bg-primary text-primary-foreground font-montserrat font-bold tracking-widest uppercase glow-primary hover:scale-105 transition-transform"
          >
            <Plus className="mr-2 h-4 w-4" />
            Discovery Pack
          </Button>
        </div>

        {/* ── Tab bar ── */}
        <div className="overflow-x-auto whitespace-nowrap flex border-b border-border">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors shrink-0',
                activeTab === key
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* ── TAB: Logged Drinks ── */}
        {activeTab === 'logged' && (
          <div className="space-y-6">
            {/* Explorer Progress */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Your Journey</p>
                  <p className="text-3xl font-semibold tabular-nums">
                    {uniqueOwned}
                    <span className="text-base font-normal text-muted-foreground ml-1">/ {totalItems}</span>
                  </p>
                </div>
                <MapPin className="h-8 w-8 text-primary shrink-0" />
              </div>
              <Progress value={progressPct} className="h-2" />
              {earnedTitles.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-2">
                  {earnedTitles.map((t) => (
                    <span key={t.label} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary">
                      <span>{t.icon}</span>
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Mastery */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-4">Mastery by Spirit</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                {masteryCats.map(({ key, label, icon }) => {
                  const catTotal = allItems.filter((i) => i.alcohol_type === key).length;
                  const catOwned = [...collectedMap.values()].filter((i) => i.alcohol_type === key).length;
                  return <CategoryMastery key={key} label={label} owned={catOwned} total={catTotal} icon={icon} />;
                })}
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-3">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Spirits</SelectItem>
                  {['whiskey','bourbon','beer','wine','cocktails','sake','vodka','rum','tequila','gin'].map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterOwned} onValueChange={setFilterOwned}>
                <SelectTrigger className="w-full md:w-44">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="owned">Discovered</SelectItem>
                  <SelectItem value="undiscovered">Undiscovered</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Item grid */}
            {collectionLoading ? (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {Array.from({ length: 24 }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-24 text-center text-muted-foreground text-sm">No items match your filter</div>
            ) : (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {filteredItems.map((item) => (
                  <StampItem
                    key={item.id}
                    item={item}
                    isOwned={collectedMap.has(item.id)}
                    collected={collectedMap.get(item.id)}
                    onClick={() => setSelectedItem(item)}
                  />
                ))}
              </div>
            )}

            {/* Your pours */}
            {profile && (
              <div className="space-y-4">
                <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Your Pours</h2>
                {loggedLoading ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
                    ))}
                  </div>
                ) : loggedPosts.length === 0 ? (
                  <div className="py-10 flex flex-col items-center gap-3 text-center">
                    <p className="text-muted-foreground text-sm">No pours logged yet</p>
                    <Button onClick={() => navigate('/create')} size="sm">Log your first pour</Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {loggedPosts.map((post) => <PostCard key={post.id} post={post} />)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: Saved ── */}
        {activeTab === 'saved' && (
          <div className="space-y-4">
            {!profile ? (
              <div className="py-16 flex flex-col items-center gap-4 text-center">
                <Heart className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-muted-foreground text-sm">Sign in to see your saved pours</p>
                <Button onClick={() => setLoginPromptOpen(true)} size="sm">Sign In</Button>
              </div>
            ) : savedLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : savedPosts.length === 0 ? (
              <div className="py-16 flex flex-col items-center gap-4 text-center">
                <Heart className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-muted-foreground text-sm">No saved pours yet</p>
                <p className="text-xs text-muted-foreground/60">Heart a pour in Discover to save it here</p>
                <Button variant="outline" onClick={() => navigate('/discover')} size="sm">Go to Discover</Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {savedPosts.map((post) => (
                  <PostCard key={post.id} post={post} onUnsave={() => handleUnsave(post.save_id)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: Want to Try ── */}
        {activeTab === 'want' && (
          <div className="space-y-4">
            {!showAddWant ? (
              <Button
                variant="outline"
                className="w-full h-11 border-dashed gap-2"
                onClick={() => { if (!profile) { setLoginPromptOpen(true); } else { setShowAddWant(true); } }}
              >
                <Plus className="h-4 w-4" />
                Add a drink
              </Button>
            ) : (
              <form onSubmit={handleAddWant} className="rounded-xl border border-border bg-card p-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="want-name" className="text-sm font-normal">Drink name</Label>
                  <Input
                    id="want-name"
                    value={wantName}
                    onChange={(e) => setWantName(e.target.value)}
                    placeholder="e.g. Negroni Sbagliato"
                    className="h-10 px-3"
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="want-category" className="text-sm font-normal">
                    Category <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Select value={wantCategory} onValueChange={(v) => setWantCategory(v as DrinkCategory)}>
                    <SelectTrigger id="want-category" className="h-10">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {DRINK_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="want-notes" className="text-sm font-normal">
                    Notes <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Textarea
                    id="want-notes"
                    value={wantNotes}
                    onChange={(e) => setWantNotes(e.target.value)}
                    placeholder="Where you heard about it, why it sounds good..."
                    rows={2}
                    className="px-3 resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={!wantName.trim() || wantSubmitting}>
                    {wantSubmitting ? 'Adding...' : 'Add'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => { setShowAddWant(false); setWantName(''); setWantCategory(''); setWantNotes(''); }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            {!profile ? (
              <div className="py-16 flex flex-col items-center gap-4 text-center">
                <ListPlus className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-muted-foreground text-sm">Sign in to build your wish list</p>
                <Button onClick={() => setLoginPromptOpen(true)} size="sm">Sign In</Button>
              </div>
            ) : wantLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : wantItems.length === 0 && !showAddWant ? (
              <div className="py-12 text-center text-muted-foreground text-sm">
                Nothing on the list yet — add a drink above
              </div>
            ) : (
              <div className="space-y-2">
                {wantItems.map((item) => (
                  <WantToTryCard key={item.id} item={item} onDelete={() => handleDeleteWant(item.id)} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Item detail modal ── */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => { if (!open) setSelectedItem(null); }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto p-0">
          {selectedItem && (() => {
            const tier = RARITY_TO_TIER[selectedItem.rarity as Rarity] ?? 'Familiar';
            const cfg = TIER_CONFIG[tier];
            const displayName = selectedItem.display_name || selectedItem.name;
            return (
              <div className="overflow-hidden rounded-xl">
                <div className="relative aspect-[16/9] bg-muted overflow-hidden">
                  {isSelectedOwned ? (
                    <>
                      <img src={selectedItem.image_url} alt={displayName} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 space-y-1">
                        <TierBadge rarity={selectedItem.rarity as Rarity} />
                        <h3 className="text-xl font-semibold text-white leading-tight">{displayName}</h3>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-muted">
                      <div className={`w-16 h-16 rounded-full border-2 border-dashed ${cfg.borderClass} flex items-center justify-center`}>
                        <Lock className="h-7 w-7 text-muted-foreground/50" />
                      </div>
                      <p className="text-muted-foreground text-sm">Undiscovered</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  {!isSelectedOwned ? (
                    <p className="text-sm text-muted-foreground">
                      Open a Discovery Pack to find this item and add it to your journal.
                    </p>
                  ) : (
                    <>
                      {selectedItem.region && (
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Globe className="h-3.5 w-3.5 shrink-0" />
                          {selectedItem.region}
                        </div>
                      )}
                      {selectedItem.flavor_notes && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Tasting Notes</p>
                          <p className="text-sm">{selectedItem.flavor_notes}</p>
                        </div>
                      )}
                      {selectedItem.description && (
                        <p className="text-sm text-muted-foreground leading-relaxed">{selectedItem.description}</p>
                      )}
                      {selectedItem.pairing_suggestions && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Pairs With</p>
                          <p className="text-sm text-muted-foreground">{selectedItem.pairing_suggestions}</p>
                        </div>
                      )}
                      {selectedCollected && (
                        <div className="pt-3 border-t space-y-1.5 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Times Found</span>
                            <span className="font-medium">{selectedCollected.collected_count}</span>
                          </div>
                          {selectedCollected.latest_acquired && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Last Discovered</span>
                              <span className="font-medium">
                                {new Date(selectedCollected.latest_acquired).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      <LoginPromptModal
        open={loginPromptOpen}
        onOpenChange={setLoginPromptOpen}
        reason="To save pours and build your wish list,"
      />
    </MainLayout>
  );
}
