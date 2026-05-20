
-- 1. Add is_official column and update official profile
ALTER TABLE profiles ADD COLUMN is_official boolean NOT NULL DEFAULT false;
UPDATE profiles SET role = 'admin', xp = 99999, level = 99, gacha_pulls = 0, is_official = true
WHERE id = '00000000-0000-0000-0000-000000000001';

-- 2. Insert 15 seed posts
INSERT INTO posts (user_id, image_url, drink_name, drink_type, alcohol_type, taste_tags, description, likes_count, comments_count, created_at)
VALUES
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_27cdb1b9-895e-41fc-bf7e-02cf2c9f6a5b.jpg','シングルモルトウイスキー','spirits','whiskey',ARRAY['苦い','強い'],'スモーキーな香りと深いコクが特徴的な一杯。アイラ島の潮風を思わせるピート香が口いっぱいに広がります🥃',142,18,now()-interval'2 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_046985eb-eaf7-410c-b319-05c17dbca200.jpg','クラフトビール IPA','beer','beer',ARRAY['苦い','フルーティー'],'地元醸造所の限定IPAをゲット！柑橘系ホップの爽やかな苦みが最高。週末の乾杯にぴったり🍺',98,12,now()-interval'3 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_6e779239-9f03-43bc-b8fa-9cc646fcecbc.jpg','ボルドー赤ワイン','wine','wine',ARRAY['苦い','フルーティー'],'2019年ヴィンテージのボルドー。タンニンが程よく溶けて滑らかな口当たり。チーズとの相性が抜群です🍷',215,31,now()-interval'4 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_43cbbe9e-fe43-4181-9465-61a77844d8a6.jpg','マルガリータ','cocktail','tequila',ARRAY['甘い','フルーティー'],'フレッシュライムをたっぷり使ったクラシックマルガリータ。塩のリムとのバランスが絶妙です🍹',176,24,now()-interval'5 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0e2ee1a7-c359-4893-9427-9b1293770e03.jpg','純米大吟醸','sake','sake',ARRAY['甘い','フルーティー'],'山田錦使用の純米大吟醸。フルーティーな香りと上品な甘み。冷やしてゆっくり味わいたい一本🍶',189,27,now()-interval'6 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_cefcbd77-6ec1-40ae-a88c-7ed6f241a5b3.jpg','モスコーミュール','cocktail','vodka',ARRAY['甘い','フルーティー'],'ジンジャービアのスパイシーさとウォッカのすっきり感が融合した夏の定番。コッパーマグがおしゃれ✨',134,19,now()-interval'7 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f28d27a9-a5c7-4b69-970f-e2833fe60f6c.jpg','エスプレッソマティーニ','cocktail','vodka',ARRAY['苦い','強い'],'深夜のバーで頼んだエスプレッソマティーニ。コーヒーの香りとウォッカの強さが絶妙なバランスで眠気も吹き飛ぶ☕🍸',203,35,now()-interval'8 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_419efbc6-0bc8-4b37-ad82-cb153693b4e7.jpg','テキーラショット','spirits','tequila',ARRAY['強い'],'友達とテキーラショットで乾杯！ライムと塩がないと飲めない派だったけど、最近ストレートが好きになってきた😆',87,22,now()-interval'9 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f1c59b59-442a-4521-a754-429236039a96.jpg','ジン・トニック','cocktail','gin',ARRAY['苦い','フルーティー'],'キュウリとローズマリーを添えたクラフトジン・トニック。ボタニカルな香りが爽やかでいくらでも飲めそう🌿',156,21,now()-interval'10 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_74be0401-b92e-4251-b4ca-8e016f13bc46.jpg','バーボン オールドファッションド','cocktail','bourbon',ARRAY['苦い','強い','甘い'],'クラシックなオールドファッションドにオレンジピールを添えて。バーボンの甘い余韻が長く続く大人の一杯🍊',247,42,now()-interval'11 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_bbbf3f4e-1a29-44cc-b6de-64cd5a686fd2.jpg','コスモポリタン','cocktail','vodka',ARRAY['甘い','フルーティー'],'映画「セックス・アンド・ザ・シティ」で有名なコスモポリタン。ライムの酸味とクランベリーの甘酸っぱさが最高💕',119,16,now()-interval'12 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_3995e47a-7576-4fda-b2b0-2ef0b81905b9.jpg','ダークラム＆コーラ','cocktail','rum',ARRAY['甘い'],'ハバナクラブのダークラムとコーラの組み合わせ。キューバリブレの定番！ライムを一絞りするのがポイント🍋',93,11,now()-interval'13 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_945176f2-8d13-45ab-8672-0da4748ede5d.jpg','アペロール スプリッツ','cocktail','cocktails',ARRAY['甘い','フルーティー'],'イタリア生まれのアペロールスプリッツ。プロセッコの泡とオレンジの苦甘さがたまらない夏の午後🧡',178,28,now()-interval'14 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d9ea21ed-f218-4fb8-ac78-c1677b5a7759.jpg','クラシックモヒート','cocktail','rum',ARRAY['甘い','フルーティー'],'フレッシュミントとライムの最強コンビ。ホワイトラムとソーダで仕上げた夏の定番カクテル🌿🍹',231,38,now()-interval'15 days'),
('00000000-0000-0000-0000-000000000001','https://miaoda-site-img.s3cdn.medo.dev/images/KLing_4d21a666-f2c7-479d-b3b8-0d2bd4ef4e60.jpg','ウイスキー・オン・ザ・ロック','spirits','whiskey',ARRAY['苦い','強い'],'大きな丸氷でゆっくり楽しむウイスキー・オン・ザ・ロック。氷が溶けるにつれて変わる味わいを楽しむのが醍醐味🥃',164,23,now()-interval'16 days');
