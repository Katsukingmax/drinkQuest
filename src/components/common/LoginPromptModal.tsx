import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Wine } from 'lucide-react';

interface LoginPromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Why login is required, e.g. "To like posts," */
  reason?: string;
}

export function LoginPromptModal({ open, onOpenChange, reason }: LoginPromptModalProps) {
  const navigate = useNavigate();

  const handleLogin = () => {
    onOpenChange(false);
    navigate('/login');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm text-center border-border bg-card">
        <DialogHeader className="items-center gap-3 pb-2">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Wine className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-lg font-semibold text-balance">
            Sign in to continue
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground text-pretty">
            {reason
              ? `${reason} Sign in to continue.`
              : 'Sign in to like, comment and log your pours.'}
            <br />
            <span className="text-xs opacity-70">It only takes a moment.</span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 pt-1">
          <Button onClick={handleLogin} className="w-full font-medium">
            Sign In / Create Account
          </Button>
          <Button
            variant="ghost"
            className="w-full text-muted-foreground hover:text-foreground"
            onClick={() => onOpenChange(false)}
          >
            Maybe later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
