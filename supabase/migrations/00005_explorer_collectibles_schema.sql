
-- Add new explorer fields to character_cards (which will serve as explorer_items)
ALTER TABLE character_cards
  ADD COLUMN IF NOT EXISTS card_category text NOT NULL DEFAULT 'drink',
  ADD COLUMN IF NOT EXISTS flavor_notes text,
  ADD COLUMN IF NOT EXISTS story text,
  ADD COLUMN IF NOT EXISTS region text,
  ADD COLUMN IF NOT EXISTS pairing_suggestions text,
  ADD COLUMN IF NOT EXISTS display_name text;

-- Remap rarity names to explorer tier names (store both, display name override)
-- We keep rarity column for RPC compatibility but add tier_label view
-- Update existing card display_names to reflect drink-exploration theme
UPDATE character_cards SET
  card_category = 'drink',
  display_name = CASE name
    WHEN 'Copper Spirit' THEN 'Highland Single Malt'
    WHEN 'Oak Sage' THEN 'Aged Oak Reserve'
    WHEN 'Amber Knight' THEN 'Smoky Islay Malt'
    WHEN 'Highland Guardian' THEN 'Highland Guardian Whisky'
    WHEN 'Grain Spirit' THEN 'Kentucky Corn Mash'
    WHEN 'Corn Keeper' THEN 'Small Batch Bourbon'
    WHEN 'Barrel Baron' THEN 'Barrel-Aged Bourbon'
    WHEN 'Kentucky King' THEN 'Master Distiller Reserve'
    WHEN 'Foam Friend' THEN 'Golden Session Ale'
    WHEN 'Malt Maiden' THEN 'Craft Pale Ale'
    WHEN 'Golden Brewer' THEN 'Imperial IPA'
    WHEN 'Hop Hero' THEN 'Triple Hopped Legend'
    WHEN 'Berry Sprite' THEN 'Pinot Noir Rouge'
    WHEN 'Grape Guardian' THEN 'Bordeaux Reserve'
    WHEN 'Crimson Sommelier' THEN 'Grand Cru Burgundy'
    WHEN 'Vineyard Empress' THEN 'Château Premier Cru'
    WHEN 'Mix Spirit' THEN 'Classic Daiquiri'
    WHEN 'Garnish Guru' THEN 'Craft Negroni'
    WHEN 'Shaker Virtuoso' THEN 'Bartender Sour'
    WHEN 'Mixology Master' THEN 'Grand Signature Cocktail'
    WHEN 'Rice Spirit' THEN 'Junmai Sake'
    WHEN 'Koji Keeper' THEN 'Daiginjo Reserve'
    WHEN 'Rice Emperor' THEN 'Aged Koshu Sake'
    WHEN 'Sakura Shogun' THEN 'Sakura Koshu Legendary'
    WHEN 'Clear Spirit' THEN 'Siberian Vodka'
    WHEN 'Ice Dancer' THEN 'Craft Distilled Vodka'
    WHEN 'Frost Warrior' THEN 'Ultra-Premium Vodka'
    WHEN 'Crystal Czar' THEN 'Imperial Crystal Vodka'
    WHEN 'Sugar Spirit' THEN 'Caribbean White Rum'
    WHEN 'Molasses Mage' THEN 'Dark Spiced Rum'
    WHEN 'Spiced Buccaneer' THEN 'Aged Havana Rum'
    WHEN 'Caribbean Captain' THEN 'Legendary Aged Rum'
    WHEN 'Cactus Friend' THEN 'Blanco Tequila'
    WHEN 'Blue Agave Sage' THEN 'Reposado Tequila'
    WHEN 'Desert Warrior' THEN 'Añejo Tequila'
    WHEN 'Agave Aztec' THEN 'Extra Añejo Legendary'
    WHEN 'Pine Spirit' THEN 'London Dry Gin'
    WHEN 'Herb Enchanter' THEN 'Craft Botanical Gin'
    WHEN 'Botanical Baron' THEN 'Japanese Craft Gin'
    WHEN 'Juniper Alchemist' THEN 'Legendary Aged Gin'
    ELSE name
  END,
  flavor_notes = CASE alcohol_type
    WHEN 'whiskey' THEN 'Smoky peat, dried fruit, vanilla oak finish'
    WHEN 'bourbon' THEN 'Caramel, toasted oak, sweet corn, cherry notes'
    WHEN 'beer' THEN 'Citrus hops, malt sweetness, crisp carbonation'
    WHEN 'wine' THEN 'Red berries, earthy tannins, long elegant finish'
    WHEN 'cocktails' THEN 'Balanced sweet-sour, aromatic herbs, citrus'
    WHEN 'sake' THEN 'Umami rice, delicate floral, subtle sweetness'
    WHEN 'vodka' THEN 'Clean crisp spirit, neutral with silky texture'
    WHEN 'rum' THEN 'Molasses sweetness, tropical spice, warm finish'
    WHEN 'tequila' THEN 'Agave earth, peppery bite, citrus zest'
    WHEN 'gin' THEN 'Juniper, botanical herbs, bright citrus'
    ELSE 'Complex and intriguing'
  END,
  region = CASE alcohol_type
    WHEN 'whiskey' THEN 'Scotland'
    WHEN 'bourbon' THEN 'Kentucky, USA'
    WHEN 'beer' THEN 'Craft Breweries'
    WHEN 'wine' THEN 'Bordeaux, France'
    WHEN 'cocktails' THEN 'Global Bars'
    WHEN 'sake' THEN 'Japan'
    WHEN 'vodka' THEN 'Eastern Europe'
    WHEN 'rum' THEN 'Caribbean'
    WHEN 'tequila' THEN 'Jalisco, Mexico'
    WHEN 'gin' THEN 'London, England'
    ELSE 'World'
  END,
  pairing_suggestions = CASE alcohol_type
    WHEN 'whiskey' THEN 'Dark chocolate, aged cheese, smoked meats'
    WHEN 'bourbon' THEN 'BBQ ribs, pecan pie, sharp cheddar'
    WHEN 'beer' THEN 'Grilled sausage, soft pretzels, aged gouda'
    WHEN 'wine' THEN 'Roast lamb, mushroom risotto, brie'
    WHEN 'cocktails' THEN 'Tapas, charcuterie, marinated olives'
    WHEN 'sake' THEN 'Sashimi, edamame, light tempura'
    WHEN 'vodka' THEN 'Caviar, blinis, smoked salmon'
    WHEN 'rum' THEN 'Grilled pineapple, jerk chicken, coconut desserts'
    WHEN 'tequila' THEN 'Ceviche, guacamole, spicy tacos'
    WHEN 'gin' THEN 'Cucumber sandwiches, seafood, herbed chicken'
    ELSE 'Enjoy as you discover'
  END;
