
-- 1. Drop the unique constraint on user_collections to allow duplicate cards
ALTER TABLE user_collections DROP CONSTRAINT user_collections_user_id_card_id_key;

-- 2. Create get_random_card_by_rarity RPC
CREATE OR REPLACE FUNCTION get_random_card_by_rarity(p_rarity text)
RETURNS TABLE(
  id uuid,
  name text,
  alcohol_type text,
  rarity text,
  image_url text,
  description text
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT
    cc.id, cc.name, cc.alcohol_type::text, cc.rarity::text,
    cc.image_url, cc.description
  FROM character_cards cc
  WHERE cc.rarity = p_rarity
  ORDER BY random()
  LIMIT 1;
$$;

-- 3. Create perform_single_gacha RPC - handles full gacha flow server-side
CREATE OR REPLACE FUNCTION perform_single_gacha(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pulls        integer;
  v_rarity_roll  numeric;
  v_rarity       text;
  v_reward_type  text;
  v_type_roll    numeric;
  v_card         RECORD;
  v_xp_amount    integer;
  v_result       jsonb;
BEGIN
  -- Check available pulls
  SELECT gacha_pulls INTO v_pulls
  FROM profiles WHERE id = p_user_id;

  IF v_pulls IS NULL OR v_pulls <= 0 THEN
    RAISE EXCEPTION 'プルが不足しています';
  END IF;

  -- Deduct 1 pull
  UPDATE profiles SET gacha_pulls = gacha_pulls - 1
  WHERE id = p_user_id;

  -- Determine rarity
  v_rarity_roll := random();
  IF    v_rarity_roll < 0.03 THEN v_rarity := 'Legendary';
  ELSIF v_rarity_roll < 0.15 THEN v_rarity := 'Epic';
  ELSIF v_rarity_roll < 0.40 THEN v_rarity := 'Rare';
  ELSE                             v_rarity := 'Common';
  END IF;

  -- Determine reward type (60% card, 40% xp)
  v_type_roll := random();
  IF v_type_roll < 0.60 THEN
    v_reward_type := 'card';
  ELSE
    v_reward_type := 'xp';
  END IF;

  IF v_reward_type = 'card' THEN
    -- Pick a random card of that rarity
    SELECT cc.id, cc.name, cc.alcohol_type::text AS alcohol_type,
           cc.rarity::text AS rarity, cc.image_url, cc.description
    INTO v_card
    FROM character_cards cc
    WHERE cc.rarity = v_rarity
    ORDER BY random()
    LIMIT 1;

    IF v_card.id IS NULL THEN
      -- Fallback: any card
      SELECT cc.id, cc.name, cc.alcohol_type::text AS alcohol_type,
             cc.rarity::text AS rarity, cc.image_url, cc.description
      INTO v_card
      FROM character_cards cc
      ORDER BY random()
      LIMIT 1;
    END IF;

    -- Add card to user collection (duplicates allowed)
    INSERT INTO user_collections (user_id, card_id)
    VALUES (p_user_id, v_card.id);

    -- Record in gacha_history
    INSERT INTO gacha_history (user_id, reward_type, reward_id, rarity)
    VALUES (p_user_id, 'card', v_card.id, v_rarity::text);

    v_result := jsonb_build_object(
      'reward_type', 'card',
      'rarity', v_rarity,
      'card_id', v_card.id,
      'card_name', v_card.name,
      'card_image_url', v_card.image_url,
      'card_alcohol_type', v_card.alcohol_type,
      'card_description', v_card.description
    );

  ELSE
    -- XP reward
    v_xp_amount := CASE v_rarity
      WHEN 'Legendary' THEN 500
      WHEN 'Epic'      THEN 200
      WHEN 'Rare'      THEN 100
      ELSE                  50
    END;

    PERFORM award_xp(p_user_id, v_xp_amount);

    -- Record in gacha_history
    INSERT INTO gacha_history (user_id, reward_type, reward_id, rarity)
    VALUES (p_user_id, 'xp', NULL, v_rarity::text);

    v_result := jsonb_build_object(
      'reward_type', 'xp',
      'rarity', v_rarity,
      'xp_amount', v_xp_amount
    );
  END IF;

  RETURN v_result;
END;
$$;

-- 4. Fix award_character_card to allow duplicates too
CREATE OR REPLACE FUNCTION award_character_card(p_user_id uuid, p_alcohol_type text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_card_id uuid;
  v_rarity_roll numeric;
  v_rarity text;
BEGIN
  v_rarity_roll := random();
  IF    v_rarity_roll < 0.03 THEN v_rarity := 'Legendary';
  ELSIF v_rarity_roll < 0.15 THEN v_rarity := 'Epic';
  ELSIF v_rarity_roll < 0.40 THEN v_rarity := 'Rare';
  ELSE                             v_rarity := 'Common';
  END IF;

  SELECT id INTO v_card_id
  FROM character_cards
  WHERE alcohol_type = p_alcohol_type::text AND rarity = v_rarity
  ORDER BY random()
  LIMIT 1;

  IF v_card_id IS NOT NULL THEN
    INSERT INTO user_collections (user_id, card_id)
    VALUES (p_user_id, v_card_id);
  END IF;

  RETURN v_card_id;
END;
$$;

-- 5. Ensure gacha_history uses text for rarity
ALTER TABLE gacha_history
  ALTER COLUMN rarity TYPE text USING rarity::text;
