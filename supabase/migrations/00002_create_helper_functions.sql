-- Function to increment likes count
CREATE OR REPLACE FUNCTION increment_likes_count(post_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE posts SET likes_count = likes_count + 1 WHERE id = post_id;
END;
$$;

-- Function to decrement likes count
CREATE OR REPLACE FUNCTION decrement_likes_count(post_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = post_id;
END;
$$;

-- Function to increment comments count
CREATE OR REPLACE FUNCTION increment_comments_count(post_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE posts SET comments_count = comments_count + 1 WHERE id = post_id;
END;
$$;

-- Function to award XP
CREATE OR REPLACE FUNCTION award_xp(user_id uuid, amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_xp integer;
  current_level integer;
  new_level integer;
BEGIN
  SELECT xp, level INTO current_xp, current_level FROM profiles WHERE id = user_id;
  
  UPDATE profiles 
  SET xp = xp + amount, 
      updated_at = now()
  WHERE id = user_id;
  
  -- Calculate new level (100 XP per level)
  new_level := FLOOR((current_xp + amount) / 100) + 1;
  
  IF new_level > current_level THEN
    UPDATE profiles 
    SET level = new_level,
        gacha_pulls = gacha_pulls + (new_level - current_level) * 2
    WHERE id = user_id;
  END IF;
END;
$$;

-- Function to check and award character card
CREATE OR REPLACE FUNCTION award_character_card(p_user_id uuid, p_alcohol_type text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  card_id uuid;
  rarity_roll numeric;
  selected_rarity text;
BEGIN
  -- Determine rarity based on probability
  rarity_roll := random();
  
  IF rarity_roll < 0.03 THEN
    selected_rarity := 'Legendary';
  ELSIF rarity_roll < 0.15 THEN
    selected_rarity := 'Epic';
  ELSIF rarity_roll < 0.40 THEN
    selected_rarity := 'Rare';
  ELSE
    selected_rarity := 'Common';
  END IF;
  
  -- Select a random card of the determined rarity and alcohol type
  SELECT id INTO card_id
  FROM character_cards
  WHERE alcohol_type = p_alcohol_type AND rarity = selected_rarity
  ORDER BY random()
  LIMIT 1;
  
  -- If card found, add to user collection
  IF card_id IS NOT NULL THEN
    INSERT INTO user_collections (user_id, card_id)
    VALUES (p_user_id, card_id)
    ON CONFLICT (user_id, card_id) DO NOTHING;
  END IF;
  
  RETURN card_id;
END;
$$;