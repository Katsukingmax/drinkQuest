
-- Add new category column to posts
ALTER TABLE posts ADD COLUMN category text NOT NULL DEFAULT 'Cocktail';

-- Migrate existing data: derive category from drink_type / alcohol_type
UPDATE posts SET category = CASE
  WHEN lower(drink_type) LIKE '%beer%' OR lower(alcohol_type) = 'beer' THEN 'Beer'
  WHEN lower(drink_type) LIKE '%wine%' OR lower(alcohol_type) = 'wine' THEN 'Wine'
  WHEN lower(drink_type) LIKE '%whiskey%' OR lower(alcohol_type) IN ('whiskey','bourbon') THEN 'Whiskey'
  WHEN lower(drink_type) LIKE '%gin%' OR lower(alcohol_type) = 'gin' THEN 'Gin'
  WHEN lower(drink_type) LIKE '%vodka%' OR lower(alcohol_type) = 'vodka' THEN 'Vodka'
  WHEN lower(drink_type) LIKE '%rum%' OR lower(alcohol_type) = 'rum' THEN 'Rum'
  WHEN lower(drink_type) LIKE '%tequila%' OR lower(alcohol_type) = 'tequila' THEN 'Tequila'
  WHEN lower(drink_type) LIKE '%sake%' OR lower(alcohol_type) = 'sake' THEN 'Sake'
  WHEN lower(drink_type) LIKE '%shochu%' THEN 'Shochu'
  WHEN lower(drink_type) LIKE '%non%' OR lower(drink_type) LIKE '%juice%' OR lower(drink_type) LIKE '%water%' THEN 'Non-Alcoholic'
  ELSE 'Cocktail'
END;

-- Remove default constraint now that data is populated
ALTER TABLE posts ALTER COLUMN category DROP DEFAULT;

-- Drop the old columns
ALTER TABLE posts DROP COLUMN IF EXISTS drink_type;
ALTER TABLE posts DROP COLUMN IF EXISTS alcohol_type;
