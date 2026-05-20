-- 1. Unified Taste Tags to Lowercase English
UPDATE posts 
SET taste_tags = ARRAY(
  SELECT lower(CASE 
    WHEN tag = '苦い' OR lower(tag) = 'bitter' THEN 'bitter'
    WHEN tag = 'フルーティー' OR lower(tag) = 'fruity' THEN 'fruity'
    WHEN tag = '甘い' OR lower(tag) = 'sweet' THEN 'sweet'
    WHEN tag = '強い' OR lower(tag) = 'strong' THEN 'strong'
    WHEN tag = '酸っぱい' OR lower(tag) = 'sour' THEN 'sour'
    WHEN tag = '辛い' OR lower(tag) = 'spicy' THEN 'spicy'
    WHEN tag = '滑らか' OR lower(tag) = 'smooth' THEN 'smooth'
    WHEN tag = 'クリーミー' OR lower(tag) = 'creamy' THEN 'creamy'
    ELSE lower(tag)
  END)
  FROM unnest(taste_tags) AS tag
);

-- 2. Localize Official Posts (Seed data)
UPDATE posts SET
  drink_name = CASE 
    WHEN drink_name = 'シングルモルトウイスキー' THEN 'Single Malt Islay Scotch'
    WHEN drink_name = 'クラフトビール IPA' THEN 'Craft IPA'
    WHEN drink_name = 'ボルドー赤ワイン' THEN 'Bordeaux Red Wine'
    WHEN drink_name = 'マルガリータ' THEN 'Classic Margarita'
    WHEN drink_name = '純米大吟醸' THEN 'Junmai Daiginjo Sake'
    WHEN drink_name = 'モスコーミュール' THEN 'Classic Moscow Mule'
    WHEN drink_name = 'エスプレッソマティーニ' THEN 'Espresso Martini'
    WHEN drink_name = 'テキーラショット' THEN 'Tequila Shots'
    WHEN drink_name = 'ジン・トニック' THEN 'Botanical Gin & Tonic'
    WHEN drink_name = 'バーボン オールドファッションド' THEN 'Bourbon Old Fashioned'
    WHEN drink_name = 'コスモポリタン' THEN 'Cosmopolitan'
    WHEN drink_name = 'ダークラム＆コーラ' THEN 'Dark Rum & Cola'
    WHEN drink_name = 'アペロール スプリッツ' THEN 'Aperol Spritz'
    WHEN drink_name = 'クラシックモヒート' THEN 'Classic Mojito'
    WHEN drink_name = 'ウイスキー・オン・ザ・ロック' THEN 'Whisky on the Rocks'
    ELSE drink_name
  END,
  description = CASE
    WHEN description LIKE 'スモーキーな香り%' THEN 'A smoky and rich single malt. The peaty aroma, reminiscent of the Islay sea breeze, fills the palate 🥃'
    WHEN description LIKE '地元醸造所の限定IPA%' THEN 'Snagged a limited edition IPA from a local brewery! The citrusy hop bitterness is incredible. Perfect for a weekend toast 🍺'
    WHEN description LIKE '2019年ヴィンテージのボルドー%' THEN 'A 2019 Bordeaux vintage. The tannins have softened nicely, creating a smooth mouthfeel. Pairs beautifully with cheese 🍷'
    WHEN description LIKE 'フレッシュライムをたっぷり使った%' THEN 'Classic Margarita with plenty of fresh lime. The balance with the salted rim is just perfect 🍹'
    WHEN description LIKE '山田錦使用の純米大吟醸%' THEN 'Junmai Daiginjo brewed with Yamada Nishiki rice. Fruity aroma and elegant sweetness. Best enjoyed chilled Sake 🍶'
    WHEN description LIKE 'ジンジャービアのスパイシーさと%' THEN 'A summer classic fusing spicy ginger beer with crisp vodka. Looks great in a copper mug ✨'
    WHEN description LIKE '深夜のバーで頼んだエスプレッソマティーニ%' THEN 'Espresso Martini ordered late at night. The coffee aroma and vodka kick are perfectly balanced ☕🍸'
    WHEN description LIKE '友達とテキーラショットで乾杯！%' THEN 'Cheers with tequila shots! I used to need lime and salt, but I started liking it straight recently 😆'
    WHEN description LIKE 'キュウリとローズマリーを添えた%' THEN 'Craft Gin & Tonic with cucumber and rosemary. The botanical scents are so refreshing I could drink this all night 🌿'
    WHEN description LIKE 'クラシックなオールドファッションドにオレンジピールを添えて%' THEN 'Bourbon Old Fashioned with an orange peel twist. A sophisticated drink with a long, sweet bourbon finish 🍊'
    WHEN description LIKE '映画「セックス・アンド・ザ・シティ」で有名な%' THEN 'The famous Cosmopolitan. The tartness of lime and the sweet-sour cranberry are just the best 💕'
    WHEN description LIKE 'ハバナクラブのダークラムとコーラの組み合わせ%' THEN 'Havana Club dark rum and cola. A Cuba Libre classic! Adding a squeeze of lime is the key 🍋'
    WHEN description LIKE 'イタリア生まれのアペロールスプリッツ%' THEN 'Italian Aperol Spritz. The bubbles of Prosecco and the bittersweet orange make for a perfect summer afternoon 🧡'
    WHEN description LIKE 'フレッシュミントとライムの最強コンビ%' THEN 'Fresh mint and lime—the ultimate combo. A summer classic finished with white rum and soda 🌿🍹'
    WHEN description LIKE '大きな丸氷でゆっくり楽しむ%' THEN 'Enjoying whisky on the rocks with a large slow-melting ice sphere. The real joy is how the flavor evolves as the ice melts 🥃'
    ELSE description
  END
WHERE user_id = '00000000-0000-0000-0000-000000000001';

-- 3. Cleanup Character Cards (just in case)
UPDATE character_cards SET
  display_name = 'Highland Guardian Whisky' WHERE name = 'Highland Guardian' AND display_name IS NULL;

-- 4. Unify any other potential Japanese tags in other tables if they exist
-- (Though my search showed they don't, this is for completeness)
