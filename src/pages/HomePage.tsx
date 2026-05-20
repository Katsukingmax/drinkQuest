import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Post, Comment } from '@/types/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Heart, MessageCircle, Send, BadgeCheck } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import MainLayout from '@/components/layouts/MainLayout';

const OFFICIAL_ID = '00000000-0000-0000-0000-000000000001';

type Tab = 'recommended' | 'following';

/* ── fetch helpers ── */
async function fetchRecommended(likedIds: Set<string>): Promise<Post[]> {
  const { data, error } = await supabase
    .from('posts')
    .select('*, profiles:user_id(id, username, avatar_url, is_official)')
    .order('likes_count', { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []).map((p) => ({ ...p, is_liked: likedIds.has(p.id) }));
}

async function fetchFollowing(userId: string, likedIds: Set<string>): Promise<Post[]> {
  const { data: followData } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId);
  const followingIds = (followData ?? []).map((f) => f.following_id);

  if (followingIds.length === 0) return [];

  const { data, error } = await supabase
    .from('posts')
    .select('*, profiles:user_id(id, username, avatar_url, is_official)')
    .in('user_id', followingIds)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []).map((p) => ({ ...p, is_liked: likedIds.has(p.id) }));
}

async function fetchLikedIds(userId: string): Promise<Set<string>> {
  const { data } = await supabase.from('likes').select('post_id').eq('user_id', userId);
  return new Set((data ?? []).map((l) => l.post_id));
}

/* ── PostCard ── */
interface PostCardProps {
  post: Post;
  onLike: (id: string, liked: boolean) => void;
  onComment: (id: string, text: string) => void;
  isLoggedIn: boolean;
}

function PostCard({ post, onLike, onComment, isLoggedIn }: PostCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentsLoaded, setCommentsLoaded] = useState(false);

  const toggleComments = async () => {
    if (!showComments && !commentsLoaded) {
      const { data } = await supabase
        .from('comments')
        .select('*, profiles:user_id(username, avatar_url)')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true });
      setComments(data ?? []);
      setCommentsLoaded(true);
    }
    setShowComments((v) => !v);
  };

  const submitComment = () => {
    if (!commentText.trim()) return;
    onComment(post.id, commentText.trim());
    setCommentText('');
    setCommentsLoaded(false); // refresh on next open
  };

  const isOfficial = (post.profiles as { is_official?: boolean } | null)?.is_official
    || post.user_id === OFFICIAL_ID;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarFallback className="text-sm font-medium">
              {post.profiles?.username?.[0]?.toUpperCase() ?? 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-medium text-sm truncate">{post.profiles?.username ?? 'Unknown'}</p>
              {isOfficial && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Official account" />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ja })}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0 space-y-0">
        {post.image_url && (
          <img
            src={post.image_url}
            alt={post.drink_name}
            className="w-full aspect-square object-cover"
            loading="lazy"
          />
        )}
        <div className="px-5 py-4 space-y-3">
          <div>
            <h3 className="font-semibold text-base leading-snug">{post.drink_name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5 capitalize">
              {post.category}
            </p>
          </div>
          {post.taste_tags && post.taste_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.taste_tags.map((tag) => (
                <span key={tag} className="px-2.5 py-0.5 text-xs bg-muted rounded-full">{tag}</span>
              ))}
            </div>
          )}
          {post.description && (
            <p className="text-sm text-pretty leading-relaxed">{post.description}</p>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-3 pt-0 px-5 pb-4">
        <div className="flex items-center gap-1 border-t pt-3">
          <Button
            variant="ghost"
            size="sm"
            disabled={!isLoggedIn}
            onClick={() => onLike(post.id, post.is_liked ?? false)}
            className={`gap-1.5 ${post.is_liked ? 'text-destructive' : 'text-muted-foreground'}`}
          >
            <Heart className={`h-4 w-4 ${post.is_liked ? 'fill-current' : ''}`} />
            <span className="text-sm tabular-nums">{post.likes_count}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleComments}
            className="gap-1.5 text-muted-foreground"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="text-sm tabular-nums">{post.comments_count}</span>
          </Button>
        </div>

        {showComments && (
          <div className="space-y-3">
            {comments.length > 0 ? (
              <div className="space-y-2">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-2">
                    <Avatar className="h-6 w-6 shrink-0">
                      <AvatarFallback className="text-[10px]">
                        {c.profiles?.username?.[0]?.toUpperCase() ?? 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium">{c.profiles?.username ?? 'Unknown'} </span>
                      <span className="text-sm">{c.content}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Be the first to comment</p>
            )}

            {isLoggedIn && (
              <div className="flex gap-2">
                <Input
                  placeholder="Add a comment…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitComment(); } }}
                  className="px-3 text-sm h-9"
                />
                <Button size="icon" className="h-9 w-9 shrink-0" onClick={submitComment}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}

/* ── PostSkeleton ── */
function PostSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="p-5 flex items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-muted animate-pulse shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-28 bg-muted animate-pulse rounded" />
          <div className="h-3 w-20 bg-muted animate-pulse rounded" />
        </div>
      </div>
      <div className="w-full aspect-square bg-muted animate-pulse" />
      <div className="p-5 space-y-2">
        <div className="h-4 w-40 bg-muted animate-pulse rounded" />
        <div className="h-3 w-24 bg-muted animate-pulse rounded" />
      </div>
    </Card>
  );
}

/* ── main page ── */
export default function HomePage() {
  const [tab, setTab] = useState<Tab>('recommended');
  const [recommendedPosts, setRecommendedPosts] = useState<Post[]>([]);
  const [followingPosts, setFollowingPosts] = useState<Post[]>([]);
  const [loadingRec, setLoadingRec] = useState(true);
  const [loadingFol, setLoadingFol] = useState(false);
  const [followingLoaded, setFollowingLoaded] = useState(false);
  const { profile } = useAuth();
  const likedIdsRef = useRef<Set<string>>(new Set());

  /* load recommended on mount */
  useEffect(() => {
    (async () => {
      setLoadingRec(true);
      if (profile) {
        likedIdsRef.current = await fetchLikedIds(profile.id);
      }
      try {
        const posts = await fetchRecommended(likedIdsRef.current);
        setRecommendedPosts(posts);
      } catch {
        toast.error('Failed to load posts');
      } finally {
        setLoadingRec(false);
      }
    })();
  }, [profile]);

  /* load following lazily when tab switches */
  useEffect(() => {
    if (tab !== 'following' || followingLoaded || !profile) return;
    (async () => {
      setLoadingFol(true);
      try {
        const posts = await fetchFollowing(profile.id, likedIdsRef.current);
        setFollowingPosts(posts);
        setFollowingLoaded(true);
      } catch {
        toast.error('Failed to load following feed');
      } finally {
        setLoadingFol(false);
      }
    })();
  }, [tab, followingLoaded, profile]);

  const updatePostLike = (setter: React.Dispatch<React.SetStateAction<Post[]>>) =>
    (postId: string, delta: number, liked: boolean) => {
      setter((prev) => prev.map((p) =>
        p.id === postId ? { ...p, likes_count: p.likes_count + delta, is_liked: liked } : p
      ));
    };

  const handleLike = async (postId: string, isLiked: boolean) => {
    if (!profile) return;
    const delta = isLiked ? -1 : 1;
    updatePostLike(setRecommendedPosts)(postId, delta, !isLiked);
    updatePostLike(setFollowingPosts)(postId, delta, !isLiked);

    if (isLiked) {
      await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', profile.id);
      await supabase.rpc('decrement_likes_count', { post_id: postId });
    } else {
      await supabase.from('likes').insert({ post_id: postId, user_id: profile.id });
      await supabase.rpc('increment_likes_count', { post_id: postId });
      const post = recommendedPosts.find((p) => p.id === postId) ?? followingPosts.find((p) => p.id === postId);
      if (post && post.user_id !== profile.id) {
        await supabase.rpc('award_xp', { user_id: post.user_id, amount: 5 });
      }
    }
  };

  const handleComment = async (postId: string, text: string) => {
    if (!profile) return;
    const { error } = await supabase.from('comments').insert({
      post_id: postId, user_id: profile.id, content: text,
    });
    if (error) { toast.error('Could not post comment'); return; }
    await supabase.rpc('increment_comments_count', { post_id: postId });

    const bump = (setter: React.Dispatch<React.SetStateAction<Post[]>>) =>
      setter((prev) => prev.map((p) => p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p));
    bump(setRecommendedPosts);
    bump(setFollowingPosts);
    toast.success('Comment posted');
  };

  const activePosts = tab === 'recommended' ? recommendedPosts : followingPosts;
  const isLoading = tab === 'recommended' ? loadingRec : loadingFol;

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold mb-1">The Feed</h1>
          <p className="text-sm text-muted-foreground">Explore what the night poured</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 border-b">
          {(['recommended', 'following'] as Tab[]).map((t) => {
            const label = t === 'recommended' ? 'For You' : 'Following';
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors duration-150
                  ${active
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Feed */}
        {isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)}
          </div>
        ) : activePosts.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <p className="text-muted-foreground text-sm">
              {tab === 'following'
                ? "You're not following anyone yet.\nExplore people in the For You tab."
                : 'No pours yet'}
            </p>
            {tab === 'following' && (
              <Button variant="outline" size="sm" onClick={() => setTab('recommended')}>
                Explore
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {activePosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onLike={handleLike}
                onComment={handleComment}
                isLoggedIn={!!profile}
              />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
