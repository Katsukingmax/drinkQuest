import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Post } from '@/types/types';
import MainLayout from '@/components/layouts/MainLayout';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { Heart, X, Bookmark, MessageCircle, RefreshCw, Search, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import { LoginPromptModal } from '@/components/common/LoginPromptModal';
import { CommentModal } from '@/components/common/CommentModal';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

// ── Types ──────────────────────────────────────────────────────────
interface PostWithProfile extends Omit<Post, 'profiles'> {
  profiles?: { username: string; avatar_url?: string | null } | null;
}

// ── Helpers ────────────────────────────────────────────────────────
function getInitials(name?: string) {
  if (!name) return '?';
  return name.slice(0, 2).toUpperCase();
}

// ── Single swipe card ──────────────────────────────────────────────
interface SwipeCardProps {
  post: PostWithProfile;
  isTop: boolean;
  stackIndex: number;  // 0 = top, 1 = next, 2 = further back
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
  onOpenComments: () => void;
}

const SWIPE_THRESHOLD = 100;
const SWIPE_VELOCITY_THRESHOLD = 400;

function SwipeCard({ post, isTop, stackIndex, onSwipeRight, onSwipeLeft, onOpenComments }: SwipeCardProps) {
  const x = useMotionValue(0);

  // Rotate card while dragging
  const rotate = useTransform(x, [-300, 0, 300], [-14, 0, 14]);
  // Direction indicator opacities
  const saveOpacity = useTransform(x, [20, 100], [0, 1]);
  const skipOpacity = useTransform(x, [-100, -20], [1, 0]);

  // Stack visual transforms
  const stackScale = [1, 0.96, 0.92][stackIndex] ?? 0.88;
  const stackY = [0, 18, 32][stackIndex] ?? 44;

  const { profile } = useAuth();

  // ── Modified: Snap back if not logged in ──
  const handleDragEnd = async (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    const xOffset = info.offset.x;
    const xVelocity = info.velocity.x;

    if (xOffset > SWIPE_THRESHOLD || xVelocity > SWIPE_VELOCITY_THRESHOLD) {
      if (!profile) {
        onSwipeRight(); // Trigger login prompt
        animate(x, 0, { type: 'spring', stiffness: 300, damping: 28 });
        return;
      }
      // fly out right
      await animate(x, 600, { duration: 0.28, ease: [0.25, 1, 0.5, 1] });
      onSwipeRight();
    } else if (xOffset < -SWIPE_THRESHOLD || xVelocity < -SWIPE_VELOCITY_THRESHOLD) {
      // fly out left (skip always allowed)
      await animate(x, -600, { duration: 0.28, ease: [0.25, 1, 0.5, 1] });
      onSwipeLeft();
    } else {
      // snap back
      animate(x, 0, { type: 'spring', stiffness: 300, damping: 28 });
    }
  };

  const username = post.profiles?.username;
  const avatarUrl = post.profiles?.avatar_url;

  return (
    <motion.div
      className="absolute inset-0"
      style={{
        scale: stackScale,
        y: stackY,
        zIndex: 10 - stackIndex,
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        originY: 1,          // rotate from bottom center
        cursor: isTop ? 'grab' : 'default',
        pointerEvents: isTop ? 'auto' : 'none',
      }}
      drag={isTop ? 'x' : false}
      dragElastic={0.08}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={isTop ? handleDragEnd : undefined}
      animate={!isTop ? { scale: stackScale, y: stackY } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      whileDrag={{ cursor: 'grabbing' }}
    >
      {/* ── Card frame ── */}
      <div className="w-full h-full rounded-2xl overflow-hidden relative bg-card select-none">

        {/* Full-bleed photo */}
        <img
          src={post.image_url}
          alt={post.drink_name}
          className="absolute inset-0 w-full h-full object-cover"
          draggable="false"
        />

        {/* Cinematic gradient overlay — heavier at bottom for readability */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.55) 65%, rgba(0,0,0,0.88) 100%)',
          }}
        />

        {/* ── SAVE indicator (right swipe) ── */}
        {isTop && (
          <motion.div
            style={{ opacity: saveOpacity }}
            className="absolute top-8 left-7 z-20"
          >
            <div className="flex items-center gap-1.5 border-2 border-primary rounded-lg px-3 py-1.5">
              <Heart className="h-4 w-4 text-primary fill-primary" />
              <span className="font-montserrat font-semibold text-sm tracking-widest uppercase text-primary">Save</span>
            </div>
          </motion.div>
        )}

        {/* ── SKIP indicator (left swipe) ── */}
        {isTop && (
          <motion.div
            style={{ opacity: skipOpacity }}
            className="absolute top-8 right-7 z-20"
          >
            <div className="flex items-center gap-1.5 border-2 border-muted-foreground/60 rounded-lg px-3 py-1.5">
              <X className="h-4 w-4 text-muted-foreground/80" />
              <span className="font-montserrat font-semibold text-sm tracking-widest uppercase text-muted-foreground/80">Skip</span>
            </div>
          </motion.div>
        )}

        {/* ── Content overlay (bottom) ── */}
        <div className="absolute bottom-0 left-0 right-0 p-6 z-10">
          {/* Tags */}
          {post.taste_tags && post.taste_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {post.taste_tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="font-montserrat text-[10px] font-medium tracking-widest uppercase px-2 py-0.5 rounded-sm bg-white/10 text-white/70 backdrop-blur-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Drink name */}
          <h2 className="font-montserrat text-2xl font-semibold text-white leading-tight mb-0.5 text-balance">
            {post.drink_name}
          </h2>

          {/* Category */}
          <p className="font-montserrat text-xs font-medium tracking-widest uppercase text-white/50 mb-3">
            {post.category}
          </p>

          {/* Caption */}
          {post.description && (
            <p className="text-sm text-white/70 leading-relaxed mb-4 line-clamp-2 text-pretty">
              {post.description}
            </p>
          )}

          {/* Footer: avatar + username + social stats */}
          <div className="flex items-end justify-between gap-3">
            {/* Author */}
            <div className="flex items-center gap-2.5 min-w-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={username}
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center ring-1 ring-white/20 shrink-0">
                  <span className="font-montserrat text-[11px] font-semibold text-white/80">
                    {getInitials(username)}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-montserrat text-sm font-medium text-white leading-none truncate">
                  {username ?? 'Anonymous'}
                </p>
              </div>
            </div>

            {/* Social stats */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5 text-white/50">
                <Heart className="h-3.5 w-3.5" />
                <span className="font-montserrat text-xs tabular-nums">
                  {post.likes_count ?? 0}
                </span>
              </div>
              {post.comments_count != null && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenComments();
                  }}
                  className="flex items-center gap-1.5 text-white/50 hover:text-white transition-colors cursor-pointer relative z-30"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="font-montserrat text-xs tabular-nums">{post.comments_count}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main page ──────────────────────────────────────────────────────
export default function SocialSwipePage() {
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [loginPromptReason, setLoginPromptReason] = useState('');
  const [commentsModalOpen, setCommentsModalOpen] = useState(false);
  const { profile } = useAuth();

  // Ref to drive programmatic swipe from buttons
  const triggerRef = useRef<{ right: () => void; left: () => void } | null>(null);

  useEffect(() => { loadPosts(); }, [profile, searchQuery]);

  const loadPosts = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('posts')
        .select('*, profiles:user_id(username, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(50);

      // Simple keyword search across multiple fields
      const filter = searchQuery;
      if (filter) {
        query = query.or(`drink_name.ilike.%${filter}%,category.ilike.%${filter}%,description.ilike.%${filter}%,taste_tags.cs.{${filter}}`);
      }

      const { data, error } = await query;
      if (error) throw error;
      setPosts((data ?? []) as PostWithProfile[]);
      setCurrentIndex(0);
    } catch {
      toast.error('Could not load posts');
    } finally {
      setLoading(false);
    }
  };

  const requireLogin = (reason: string) => {
    setLoginPromptReason(reason);
    setLoginPromptOpen(true);
  };

  // Called when card flies right
  const handleSwipeRight = async () => {
    if (!profile) { requireLogin('To save pours to your Journal,'); return; }
    const post = posts[currentIndex];
    if (!post) return;
    try {
      await supabase.from('likes').insert({ post_id: post.id, user_id: profile.id });
      await supabase.rpc('increment_likes_count', { post_id: post.id });
      await supabase.from('saved_posts').insert({ user_id: profile.id, post_id: post.id });
      
      // Update mission progress
      await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'save_post' });
      if (post.category === 'Whiskey') {
        await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'like_whiskey' });
      }
      const hour = new Date().getHours();
      if (hour >= 22 || hour < 4) { // 10 PM to 4 AM
        await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'save_late_night' });
      }

      // Award XP to poster
      await supabase.rpc('award_xp', { user_id: post.user_id, amount: 10 });
      toast.success('Saved to your Journal');
    } catch { /* duplicate silently ignored */ }
    setCurrentIndex((p) => p + 1);
  };

  // Called when card flies left
  const handleSwipeLeft = () => {
    setCurrentIndex((p) => p + 1);
  };

  // Button: like & save (programmatic right swipe)
  const handleButtonSave = async () => {
    if (!profile) { requireLogin('To save pours to your Journal,'); return; }
    await handleSwipeRight();
  };

  // Button: skip (programmatic left swipe)
  const handleButtonSkip = () => {
    handleSwipeLeft();
  };

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleButtonSave();
      if (e.key === 'ArrowLeft')  handleButtonSkip();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentIndex, profile]);

  const remaining = posts.length - currentIndex;
  const visiblePosts = posts.slice(currentIndex, currentIndex + 3);

  // ── Loading state ──────────────────────────────────────────────
  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="h-[calc(100dvh-64px)] md:h-[calc(100dvh-80px)] flex flex-col max-w-lg mx-auto px-4 py-4 md:py-6 overflow-hidden">

        {/* ── Header ── */}
        <div className="mb-4 flex flex-col gap-3 shrink-0">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="font-montserrat text-xl md:text-2xl font-semibold tracking-tight text-foreground">
                Discover
              </h1>
              <p className="font-montserrat text-[10px] md:text-xs text-muted-foreground mt-0.5 tracking-wide">
                Tonight's inspiration
              </p>
            </div>
            {remaining > 0 && (
              <span className="font-montserrat text-[10px] md:text-xs text-muted-foreground tabular-nums mt-1">
                {currentIndex + 1} / {posts.length}
              </span>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder="Search drinks, moods, bars..."
              className="pl-10 h-9 bg-muted/40 border-border/40 focus:bg-muted/60 transition-all font-montserrat text-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <SearchX className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* ── Card stack ── */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {remaining > 0 ? (
            <>
              {/* Stack container */}
              <div
                className="relative w-full flex-1 min-h-0"
              >
                {/* Render up to 3 cards (back to front) */}
                {[...visiblePosts].reverse().map((post, reversedIdx) => {
                  const stackIndex = visiblePosts.length - 1 - reversedIdx;
                  const isTop = stackIndex === 0;
                  const absoluteIdx = currentIndex + stackIndex;

                  return (
                    <SwipeCard
                      key={post.id + absoluteIdx}
                      post={post}
                      isTop={isTop}
                      stackIndex={stackIndex}
                      onSwipeRight={handleSwipeRight}
                      onSwipeLeft={handleSwipeLeft}
                      onOpenComments={() => setCommentsModalOpen(true)}
                    />
                  );
                })}
              </div>

              {/* ── Hint ── */}
              <p className="text-center font-montserrat text-[10px] text-muted-foreground/50 tracking-wider my-2 select-none shrink-0">
                drag  ·  or use buttons below
              </p>

              {/* ── Action buttons ── */}
              <div className="flex justify-center items-center gap-6 md:gap-8 py-2 shrink-0">
                {/* Skip */}
                <button
                  type="button"
                  onClick={handleButtonSkip}
                  aria-label="Skip"
                  className={cn(
                    'w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-150',
                    'bg-muted border border-border',
                    'hover:bg-muted/80 hover:scale-105 active:scale-95'
                  )}
                >
                  <X className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                </button>

                {/* Save (primary) */}
                <button
                  type="button"
                  onClick={handleButtonSave}
                  aria-label="Save"
                  className={cn(
                    'w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center transition-all duration-150',
                    'bg-primary',
                    'hover:opacity-90 hover:scale-105 active:scale-95 glow-primary'
                  )}
                >
                  <Heart className="h-5 w-5 md:h-6 md:w-6 text-primary-foreground" />
                </button>

                {/* Bookmark */}
                <button
                  type="button"
                  onClick={async () => {
                    if (!profile) { requireLogin('To bookmark pours,'); return; }
                    const post = posts[currentIndex];
                    if (!post) return;
                    const { error } = await supabase
                      .from('saved_posts')
                      .insert({ user_id: profile.id, post_id: post.id });
                    if (error?.code === '23505') toast('Already saved');
                    else if (!error) { 
                      toast.success('Saved to Journal'); 
                      await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'save_post' });
                      setCurrentIndex((p) => p + 1); 
                    }
                  }}
                  aria-label="Bookmark"
                  className={cn(
                    'w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-150',
                    'bg-muted border border-border',
                    'hover:bg-muted/80 hover:scale-105 active:scale-95'
                  )}
                >
                  <Bookmark className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                </button>
              </div>
            </>
          ) : (
            /* ── Empty state ── */
            <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center py-16">
              <div className="space-y-2">
                <p className="font-montserrat text-lg font-medium text-foreground">
                  You've seen it all
                </p>
                <p className="font-montserrat text-sm text-muted-foreground">
                  Check back later for new pours
                </p>
              </div>
              <button
                type="button"
                onClick={loadPosts}
                className={cn(
                  'inline-flex items-center gap-2 px-5 py-2.5 rounded-full',
                  'font-montserrat text-sm font-medium',
                  'border border-border text-foreground',
                  'hover:bg-muted transition-colors'
                )}
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>
          )}
        </div>
      </div>

      <LoginPromptModal
        open={loginPromptOpen}
        onOpenChange={setLoginPromptOpen}
        reason={loginPromptReason}
      />

      {posts[currentIndex] && (
        <CommentModal
          postId={posts[currentIndex].id}
          open={commentsModalOpen}
          onOpenChange={setCommentsModalOpen}
          commentsCount={posts[currentIndex].comments_count}
          onRequireLogin={(reason) => {
            setCommentsModalOpen(false);
            requireLogin(reason);
          }}
          onCommentAdded={() => {
            setPosts((prev) => {
              const updated = [...prev];
              if (updated[currentIndex]) {
                updated[currentIndex] = {
                  ...updated[currentIndex],
                  comments_count: (updated[currentIndex].comments_count || 0) + 1,
                };
              }
              return updated;
            });
          }}
          onCommentDeleted={() => {
            setPosts((prev) => {
              const updated = [...prev];
              if (updated[currentIndex]) {
                updated[currentIndex] = {
                  ...updated[currentIndex],
                  comments_count: Math.max(0, (updated[currentIndex].comments_count || 0) - 1),
                };
              }
              return updated;
            });
          }}
        />
      )}
    </MainLayout>
  );
}
