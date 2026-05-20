import { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import type { Comment } from '@/types/types';
import { cn } from '@/lib/utils';

interface CommentModalProps {
  postId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commentsCount: number;
  onCommentAdded?: () => void;
  onCommentDeleted?: () => void;
  onRequireLogin?: (reason: string) => void;
}

export function CommentModal({
  postId,
  open,
  onOpenChange,
  commentsCount: initialCount,
  onCommentAdded,
  onCommentDeleted,
  onRequireLogin,
}: CommentModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState('');
  const { profile } = useAuth();

  useEffect(() => {
    if (open && postId) {
      loadComments();
    }
  }, [open, postId]);

  const loadComments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .select('*, profiles:user_id(username, avatar_url)')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setComments((data || []) as Comment[]);
    } catch (error) {
      console.error('Error loading comments:', error);
      toast.error('Could not load comments');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newComment.trim() || submitting) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: profile.id,
          content: newComment.trim(),
        })
        .select('*, profiles:user_id(username, avatar_url)')
        .single();

      if (error) throw error;

      setComments((prev) => [...prev, data as Comment]);
      setNewComment('');
      
      // Update comments_count in posts table
      await supabase.rpc('increment_comments_count', { post_id: postId });
      
      if (onCommentAdded) onCommentAdded();
      toast.success('Comment posted');
    } catch (error) {
      console.error('Error posting comment:', error);
      toast.error('Could not post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      setComments((prev) => prev.filter((c) => c.id !== commentId));
      await supabase.rpc('decrement_comments_count', { post_id: postId });
      
      if (onCommentDeleted) onCommentDeleted();
      toast.success('Comment deleted');
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Could not delete comment');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md p-0 overflow-hidden flex flex-col max-h-[85dvh] bg-card border-border">
        <DialogHeader className="p-4 border-b border-border/60 shrink-0">
          <DialogTitle className="font-montserrat text-lg font-semibold flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            Comments
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 px-4 py-2">
          {loading ? (
            <div className="flex flex-col gap-4 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 bg-muted rounded" />
                    <div className="h-3 w-full bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground/60">
              <MessageCircle className="h-10 w-10 mb-2 opacity-20" />
              <p className="text-sm font-montserrat">No comments yet.</p>
              <p className="text-[10px] font-montserrat uppercase tracking-wider">Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-5 py-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3 items-start group">
                  <Avatar className="w-8 h-8 ring-1 ring-border/60">
                    <AvatarImage src={comment.profiles?.avatar_url || ''} />
                    <AvatarFallback className="text-[10px] bg-muted">
                      {comment.profiles?.username?.slice(0, 2).toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-montserrat text-xs font-semibold text-foreground truncate">
                        {comment.profiles?.username || 'Anonymous'}
                      </span>
                      <span className="text-[9px] text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed break-words">
                      {comment.content}
                    </p>
                  </div>
                  {profile?.id === comment.user_id && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t border-border/60 bg-muted/20 shrink-0">
          {profile ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <Input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 h-9 bg-background border-border/60 font-montserrat text-sm"
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={!newComment.trim() || submitting}
                className={cn(
                  "h-9 w-9 rounded-full shrink-0 transition-all",
                  !newComment.trim() ? "opacity-50" : "opacity-100"
                )}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <div className="text-center py-1">
              <button 
                onClick={() => onRequireLogin?.('To join the conversation,')}
                className="text-xs text-primary font-montserrat hover:underline cursor-pointer"
              >
                Sign in to join the conversation
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
