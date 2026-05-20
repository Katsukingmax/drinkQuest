import { useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart, X, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

const SAMPLE_DRINKS = [
  { name: 'Old Fashioned', type: 'Cocktail', alcoholType: 'whiskey', image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400' },
  { name: 'IPA Beer', type: 'Beer', alcoholType: 'beer', image: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400' },
  { name: 'Red Wine', type: 'Wine', alcoholType: 'wine', image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400' },
  { name: 'Margarita', type: 'Cocktail', alcoholType: 'tequila', image: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400' },
  { name: 'Mojito', type: 'Cocktail', alcoholType: 'rum', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400' },
  { name: 'Gin & Tonic', type: 'Cocktail', alcoholType: 'gin', image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400' },
  { name: 'Whiskey Sour', type: 'Cocktail', alcoholType: 'whiskey', image: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=400' },
  { name: 'Sake', type: 'Rice Wine', alcoholType: 'sake', image: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=400' },
];

export default function PreferencesPage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipeCount, setSwipeCount] = useState(0);
  const { profile } = useAuth();

  const handleSwipe = async (liked: boolean) => {
    if (!profile || currentIndex >= SAMPLE_DRINKS.length) return;

    const drink = SAMPLE_DRINKS[currentIndex];

    try {
      await supabase.from('preferences').insert({
        user_id: profile.id,
        drink_type: drink.alcoholType,
        preference_score: liked ? 1 : -1,
      });

      setCurrentIndex((prev) => prev + 1);
      setSwipeCount((prev) => prev + 1);

      if (currentIndex + 1 >= SAMPLE_DRINKS.length) {
        toast.success('Preference learning complete! Your taste profile has been updated.');
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(`Failed to save preference: ${error.message}`);
      }
    }
  };

  const currentDrink = SAMPLE_DRINKS[currentIndex];
  const progress = (swipeCount / SAMPLE_DRINKS.length) * 100;

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold mb-2">Palate</h1>
          <p className="text-sm text-muted-foreground">Shape your taste profile</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">
              {swipeCount} / {SAMPLE_DRINKS.length}
            </span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="relative h-[600px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {currentDrink ? (
              <motion.div
                key={currentIndex}
                initial={{ scale: 0.8, opacity: 0, rotateY: -90 }}
                animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                exit={{ scale: 0.8, opacity: 0, rotateY: 90 }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <Card className="overflow-hidden">
                  <CardContent className="p-0">
                    <img
                      src={currentDrink.image}
                      alt={currentDrink.name}
                      className="w-full aspect-square object-cover"
                    />
                    <div className="p-6 space-y-2">
                      <h3 className="text-xl font-semibold">{currentDrink.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {currentDrink.type} • {currentDrink.alcoholType}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-center space-x-4 mt-6">
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => handleSwipe(false)}
                    className="w-20 h-20 rounded-full"
                  >
                    <X className="h-8 w-8" />
                  </Button>
                  <Button
                    size="lg"
                    onClick={() => handleSwipe(true)}
                    className="w-20 h-20 rounded-full bg-destructive hover:bg-destructive/90"
                  >
                    <Heart className="h-8 w-8" />
                  </Button>
                </div>

                <p className="text-center text-sm text-muted-foreground mt-4">
                  Swipe <Heart className="inline h-4 w-4" /> if you like it, <X className="inline h-4 w-4" /> if you don't
                </p>
              </motion.div>
            ) : (
              <Card className="p-12 text-center space-y-4">
                <Sparkles className="h-16 w-16 mx-auto text-primary" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">All Done!</h3>
                  <p className="text-muted-foreground">
                    Your taste profile has been created. Check out personalized recommendations!
                  </p>
                </div>
              </Card>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MainLayout>
  );
}
