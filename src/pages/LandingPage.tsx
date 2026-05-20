import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';
import { Compass, Heart, Camera, Share2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && profile) {
      navigate('/discover', { replace: true });
    }
  }, [profile, loading, navigate]);

  if (loading || profile) {
    return (
      <div className="min-h-screen w-full bg-[#0a0c10] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-[#0a0c10] overflow-hidden flex flex-col">
      {/* Background Images - Using provided URLs */}
      <div className="absolute inset-0 z-0">
        {/* Mobile Background */}
        <div 
          className="md:hidden w-full h-full bg-cover bg-center"
          style={{ backgroundImage: "url('https://miaoda-conversation-file.s3cdn.medo.dev/user-bc5o16h1vegw/app-bcyztaibcw01/20260520/appicon1.png')" }}
        />
        {/* Desktop Background */}
        <div 
          className="hidden md:block w-full h-full bg-cover bg-center"
          style={{ backgroundImage: "url('https://miaoda-conversation-file.s3cdn.medo.dev/user-bc5o16h1vegw/app-bcyztaibcw01/20260520/appicon2.png')" }}
        />
        {/* Gradient Overlay for better readability of the button if needed, 
            though the image already has content. The user wants it to look EXACTLY like the image.
            If I just show the image, how do they enter the app?
            I'll add a subtle overlay and a call to action at the bottom.
        */}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Main Content Area - Clickable to enter */}
      <div 
        className="relative z-10 flex-1 flex flex-col items-center justify-end cursor-pointer pb-24 px-6"
        onClick={() => navigate('/discover')}
      >
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1.5 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <p className="font-montserrat text-[10px] font-bold text-white/40 tracking-[0.4em] uppercase">
            Tap to Begin
          </p>
        </motion.div>
      </div>
      
      {/* Decorative text at the very bottom */}
      <div className="relative z-10 p-4 text-center">
        <p className="text-[9px] font-montserrat text-white/20 uppercase tracking-[0.3em]">
          &copy; 2026 DrinkQuest Adventure Society
        </p>
      </div>
    </div>
  );
}
