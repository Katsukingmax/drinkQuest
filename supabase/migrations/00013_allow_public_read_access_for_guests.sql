-- Allow anyone (including guests) to view posts
DROP POLICY IF EXISTS "Anyone can view posts" ON posts;
CREATE POLICY "Anyone can view posts" ON posts
FOR SELECT TO public
USING (true);

-- Allow anyone (including guests) to view basic profile info
DROP POLICY IF EXISTS "Anyone can view public profiles" ON profiles;
CREATE POLICY "Anyone can view public profiles" ON profiles
FOR SELECT TO public
USING (true);

-- Ensure missions can be viewed by guests (for display)
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view missions" ON missions;
CREATE POLICY "Anyone can view missions" ON missions
FOR SELECT TO public
USING (true);

-- Ensure character_cards can be viewed by guests
ALTER TABLE character_cards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view character_cards" ON character_cards;
CREATE POLICY "Anyone can view character_cards" ON character_cards
FOR SELECT TO public
USING (true);

-- Ensure bars can be viewed by guests
ALTER TABLE bars ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view bars" ON bars;
CREATE POLICY "Anyone can view bars" ON bars
FOR SELECT TO public
USING (true);
