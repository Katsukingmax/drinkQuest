import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { DrinkSuggestion, TasteTag, DrinkCategory, AlcoholType } from '@/types/types';
import { DRINK_CATEGORIES, CATEGORY_TO_ALCOHOL_TYPE } from '@/types/types';
import MainLayout from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Camera, Loader2, Sparkles, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const TASTE_TAGS: TasteTag[] = ['sweet', 'bitter', 'fruity', 'strong', 'smooth', 'spicy', 'sour', 'creamy'];

const CATEGORY_EMOJI: Record<DrinkCategory, string> = {
  Cocktail: '🍸', Beer: '🍺', Wine: '🍷', Whiskey: '🥃', Gin: '🫧',
  Vodka: '🧊', Rum: '🌴', Tequila: '🌵', Sake: '🍶', Shochu: '🥂',
  'Non-Alcoholic': '🥤',
};

export default function CreatePostPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [recognizing, setRecognizing] = useState(false);
  const [suggestions, setSuggestions] = useState<DrinkSuggestion[]>([]);
  const [drinkName, setDrinkName] = useState('');
  const [category, setCategory] = useState<DrinkCategory | ''>('');
  const [tasteTags, setTasteTags] = useState<TasteTag[]>([]);
  const [description, setDescription] = useState('');
  const [showDesc, setShowDesc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { profile } = useAuth();
  const navigate = useNavigate();

  const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max = 1080;
          let { width, height } = img;
          if (width > max || height > max) {
            if (width > height) { height = (height / width) * max; width = max; }
            else { width = (width / height) * max; height = max; }
          }
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => blob
              ? resolve(new File([blob], file.name.replace(/\.[^/.]+$/, '.webp'), { type: 'image/webp' }))
              : reject(new Error('Compression failed')),
            'image/webp', 0.8
          );
        };
      };
      reader.onerror = reject;
    });
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = file.size > 1024 * 1024 ? await compressImage(file) : file;
      setImageFile(processed);
      setImagePreview(URL.createObjectURL(processed));
      await recognizeDrink(processed);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(`Could not process image: ${err.message}`);
    }
  };

  const recognizeDrink = async (file: File) => {
    if (!profile) return;
    setRecognizing(true);
    try {
      const fileName = `${profile.id}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from('drink-images').upload(fileName, file);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('drink-images').getPublicUrl(fileName);
      const { data, error } = await supabase.functions.invoke('recognize-drink', {
        body: { imageUrl: urlData.publicUrl },
      });
      if (error) throw error;
      const suggs: DrinkSuggestion[] = data?.suggestions || [];
      setSuggestions(suggs);
      if (suggs.length > 0) {
        // Auto-apply top suggestion
        applysuggestion(suggs[0]);
      }
    } catch {
      // Silent — user can enter manually
    } finally {
      setRecognizing(false);
    }
  };

  const applysuggestion = (s: DrinkSuggestion) => {
    setDrinkName(s.name);
    // Map alcoholType to category
    const catMap: Record<AlcoholType, DrinkCategory> = {
      whiskey: 'Whiskey', bourbon: 'Whiskey', beer: 'Beer', cocktails: 'Cocktail',
      sake: 'Sake', wine: 'Wine', vodka: 'Vodka', rum: 'Rum', tequila: 'Tequila', gin: 'Gin',
    };
    setCategory(s.category || catMap[s.alcoholType] || 'Cocktail');
  };

  const toggleTag = (tag: TasteTag) =>
    setTasteTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !imageFile || !drinkName.trim() || !category) {
      toast.error('Photo, drink name and category are required');
      return;
    }
    setSubmitting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data: statsData } = await supabase
        .from('daily_stats').select('posts_count, rewarded_posts_count')
        .eq('user_id', profile.id).eq('stat_date', today).maybeSingle();

      const postsCount = statsData?.posts_count || 0;
      const rewardedPostsCount = statsData?.rewarded_posts_count || 0;
      const canEarnRewards = rewardedPostsCount < 3;

      const fileName = `${profile.id}/${Date.now()}_${imageFile.name}`;
      const { error: uploadErr } = await supabase.storage.from('drink-images').upload(fileName, imageFile);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('drink-images').getPublicUrl(fileName);

      const { error: postErr } = await supabase.from('posts').insert({
        user_id: profile.id,
        image_url: urlData.publicUrl,
        drink_name: drinkName.trim(),
        category,
        taste_tags: tasteTags,
        description: description.trim() || null,
      });
      if (postErr) throw postErr;

      await supabase.from('daily_stats').upsert({
        user_id: profile.id,
        stat_date: today,
        posts_count: postsCount + 1,
        rewarded_posts_count: canEarnRewards ? rewardedPostsCount + 1 : rewardedPostsCount,
      });

      if (canEarnRewards) {
        await supabase.rpc('award_xp', { user_id: profile.id, amount: 20 });
        const alcoholType = CATEGORY_TO_ALCOHOL_TYPE[category as DrinkCategory];
        const { data: cardData } = await supabase.rpc('award_character_card', {
          p_user_id: profile.id,
          p_alcohol_type: alcoholType,
        });
        
        // Update mission progress
        await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'post' });
        if (category === 'Cocktail') {
          await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'post_cocktail' });
        }

        toast.success(cardData ? 'Pour logged — XP and card earned 🎉' : 'Pour logged — XP earned ✨');
      } else {
        toast.info('Pour logged (daily reward cap reached)');
      }
      navigate('/');
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(`Could not log pour: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const isReady = !!imageFile && !!drinkName.trim() && !!category;

  return (
    <MainLayout>
      <div className="max-w-lg mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Capture the Night</h1>
          <p className="text-sm text-muted-foreground mt-1">Remember the pour</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">

          {/* ── 1. Photo ── */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Photo <span className="text-primary">*</span></Label>
            <label
              htmlFor="image-upload"
              className={cn(
                'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed cursor-pointer transition-all overflow-hidden',
                imagePreview
                  ? 'border-primary/40 h-64'
                  : 'border-border hover:border-primary/50 h-48 bg-card'
              )}
            >
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <span className="text-white text-sm font-medium">Change Photo</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 p-6 text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Camera className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Tap to add a photo</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Camera roll or camera</p>
                  </div>
                </div>
              )}
              {recognizing && (
                <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                  <div className="flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
                    <span className="text-white text-xs">AI reading…</span>
                  </div>
                </div>
              )}
            </label>
            <input id="image-upload" type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
          </div>

          {/* ── AI suggestions ── */}
          {suggestions.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                AI suggestions — tap to apply
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applysuggestion(s)}
                    className="text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:border-primary/60 hover:text-foreground text-muted-foreground transition-colors"
                  >
                    {s.name}
                    <span className="ml-1 opacity-50">{(s.confidence * 100).toFixed(0)}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── 2. Drink Name ── */}
          <div className="space-y-2">
            <Label htmlFor="drink-name" className="text-sm font-medium">
              Drink Name <span className="text-primary">*</span>
            </Label>
            <Input
              id="drink-name"
              value={drinkName}
              onChange={(e) => setDrinkName(e.target.value)}
              placeholder="e.g. Old Fashioned"
              className="h-12 px-4 text-base bg-card border-border rounded-xl focus-visible:ring-primary"
            />
          </div>

          {/* ── 3. Category (chip grid) ── */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              Category <span className="text-primary">*</span>
            </Label>
            <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
              {DRINK_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border py-3 px-2 text-center transition-all select-none',
                    category === cat
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  )}
                >
                  <span className="text-xl leading-none">{CATEGORY_EMOJI[cat]}</span>
                  <span className="text-xs font-medium leading-tight">{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── 4. Taste Tags (optional chip row) ── */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">
              Taste Tags <span className="text-xs font-normal">(optional)</span>
            </Label>
            <div className="flex flex-wrap gap-2">
              {TASTE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-sm border transition-all select-none',
                    tasteTags.includes(tag)
                      ? 'border-primary bg-primary/10 text-foreground font-medium'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* ── 5. Description (collapsed by default) ── */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowDesc((v) => !v)}
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown className={cn('h-4 w-4 transition-transform', showDesc && 'rotate-180')} />
              Notes <span className="text-xs">(optional)</span>
            </button>
            {showDesc && (
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What made this one special…"
                rows={3}
                className="px-4 bg-card border-border rounded-xl resize-none"
              />
            )}
          </div>

          {/* ── Submit ── */}
          <Button
            type="submit"
            disabled={!isReady || submitting}
            className={cn(
              'w-full h-13 text-base font-semibold rounded-xl transition-all',
              isReady ? 'glow-primary' : ''
            )}
          >
            {submitting
              ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Logging…</>
              : 'Log the Pour ✨'
            }
          </Button>
        </form>
      </div>
    </MainLayout>
  );
}
