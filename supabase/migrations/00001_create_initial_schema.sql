-- Create user role enum
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

-- Create profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  username text UNIQUE NOT NULL,
  role public.user_role NOT NULL DEFAULT 'user'::public.user_role,
  xp integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  gacha_pulls integer NOT NULL DEFAULT 3,
  avatar_url text,
  profile_decoration text,
  daily_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create posts table
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  drink_name text NOT NULL,
  drink_type text NOT NULL,
  alcohol_type text NOT NULL,
  taste_tags text[] NOT NULL DEFAULT '{}',
  description text,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create character_cards table
CREATE TABLE public.character_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  alcohol_type text NOT NULL,
  rarity text NOT NULL CHECK (rarity IN ('Common', 'Rare', 'Epic', 'Legendary')),
  image_url text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create user_collections table
CREATE TABLE public.user_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  card_id uuid NOT NULL REFERENCES public.character_cards(id) ON DELETE CASCADE,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, card_id)
);

-- Create preferences table
CREATE TABLE public.preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  drink_type text NOT NULL,
  preference_score integer NOT NULL CHECK (preference_score IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create missions table
CREATE TABLE public.missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  mission_type text NOT NULL,
  target_count integer NOT NULL,
  reward_type text NOT NULL,
  reward_amount integer NOT NULL,
  is_daily boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create achievements table
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  unlock_criteria text NOT NULL,
  badge_icon text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create user_achievements table
CREATE TABLE public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Create user_missions table
CREATE TABLE public.user_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mission_id uuid NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  claimed boolean NOT NULL DEFAULT false,
  reset_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, mission_id, reset_date)
);

-- Create likes table
CREATE TABLE public.likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

-- Create comments table
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create follows table
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Create daily_stats table
CREATE TABLE public.daily_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stat_date date NOT NULL DEFAULT CURRENT_DATE,
  posts_count integer NOT NULL DEFAULT 0,
  rewarded_posts_count integer NOT NULL DEFAULT 0,
  xp_earned integer NOT NULL DEFAULT 0,
  is_rest_day boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, stat_date)
);

-- Create gacha_history table
CREATE TABLE public.gacha_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reward_type text NOT NULL,
  reward_id uuid,
  rarity text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create bars table for recommendations
CREATE TABLE public.bars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  specialties text[] NOT NULL DEFAULT '{}',
  alcohol_types text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create storage bucket for drink images
INSERT INTO storage.buckets (id, name, public) VALUES ('drink-images', 'drink-images', true);

-- Storage policies for drink-images bucket
CREATE POLICY "Anyone can view drink images" ON storage.objects FOR SELECT USING (bucket_id = 'drink-images');
CREATE POLICY "Authenticated users can upload drink images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'drink-images');
CREATE POLICY "Users can update their own drink images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'drink-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own drink images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'drink-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create trigger function for new user
CREATE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    'user'::public.user_role
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Create helper function for role checking
CREATE OR REPLACE FUNCTION has_role(uid uuid, role_name text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = uid AND p.role = role_name::user_role
  );
$$;

-- RLS Policies for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Anyone can view public profiles" ON profiles
  FOR SELECT TO authenticated USING (true);

-- RLS Policies for posts
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view posts" ON posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create their own posts" ON posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own posts" ON posts FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own posts" ON posts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for character_cards
ALTER TABLE public.character_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view character cards" ON character_cards FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage character cards" ON character_cards FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for user_collections
ALTER TABLE public.user_collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own collections" ON user_collections FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view others' collections" ON user_collections FOR SELECT TO authenticated USING (true);
CREATE POLICY "System can insert collections" ON user_collections FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- RLS Policies for preferences
ALTER TABLE public.preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own preferences" ON preferences FOR ALL TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for missions
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view missions" ON missions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage missions" ON missions FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for achievements
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view achievements" ON achievements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage achievements" ON achievements FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for user_achievements
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own achievements" ON user_achievements FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view others' achievements" ON user_achievements FOR SELECT TO authenticated USING (true);
CREATE POLICY "System can insert achievements" ON user_achievements FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- RLS Policies for user_missions
ALTER TABLE public.user_missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own missions" ON user_missions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own missions" ON user_missions FOR ALL TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for likes
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view likes" ON likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create likes" ON likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own likes" ON likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for comments
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view comments" ON comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create comments" ON comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own comments" ON comments FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own comments" ON comments FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for follows
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view follows" ON follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create follows" ON follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can delete their own follows" ON follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- RLS Policies for daily_stats
ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own stats" ON daily_stats FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own stats" ON daily_stats FOR ALL TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for gacha_history
ALTER TABLE public.gacha_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own gacha history" ON gacha_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "System can insert gacha history" ON gacha_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- RLS Policies for bars
ALTER TABLE public.bars ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view bars" ON bars FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage bars" ON bars FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));