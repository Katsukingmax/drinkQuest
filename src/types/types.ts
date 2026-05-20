// Database types
export type UserRole = 'user' | 'admin';

/** Internal DB rarity key — kept for RPC compatibility */
export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

/** Display tier names shown in the Explorer theme */
export type ExplorerTier = 'Familiar' | 'Notable' | 'Celebrated' | 'Iconic';

export type CardCategory = 'drink' | 'scene' | 'region' | 'flavor' | 'persona';

export type AlcoholType = 'whiskey' | 'bourbon' | 'beer' | 'cocktails' | 'sake' | 'wine' | 'vodka' | 'rum' | 'tequila' | 'gin';

/** Unified post category replacing drink_type + alcohol_type */
export type DrinkCategory =
  | 'Cocktail' | 'Beer' | 'Wine' | 'Whiskey' | 'Gin'
  | 'Vodka' | 'Rum' | 'Tequila' | 'Sake' | 'Shochu' | 'Non-Alcoholic';

export const DRINK_CATEGORIES: DrinkCategory[] = [
  'Cocktail', 'Beer', 'Wine', 'Whiskey', 'Gin',
  'Vodka', 'Rum', 'Tequila', 'Sake', 'Shochu', 'Non-Alcoholic',
];

/** Map new category → legacy alcohol_type for RPC compatibility */
export const CATEGORY_TO_ALCOHOL_TYPE: Record<DrinkCategory, AlcoholType> = {
  Cocktail: 'cocktails',
  Beer: 'beer',
  Wine: 'wine',
  Whiskey: 'whiskey',
  Gin: 'gin',
  Vodka: 'vodka',
  Rum: 'rum',
  Tequila: 'tequila',
  Sake: 'sake',
  Shochu: 'sake',
  'Non-Alcoholic': 'beer',
};

export type TasteTag = 'sweet' | 'bitter' | 'fruity' | 'strong' | 'smooth' | 'spicy' | 'sour' | 'creamy';

export const RARITY_TO_TIER: Record<Rarity, ExplorerTier> = {
  Common: 'Familiar',
  Rare: 'Notable',
  Epic: 'Celebrated',
  Legendary: 'Iconic',
};

export interface Profile {
  id: string;
  email: string | null;
  username: string;
  role: UserRole;
  xp: number;
  level: number;
  gacha_pulls: number;
  avatar_url: string | null;
  profile_decoration: string | null;
  daily_streak: number;
  last_active_date: string | null;
  created_at: string;
  updated_at: string;
  is_official?: boolean;
  language?: string;
}

export interface Post {
  id: string;
  user_id: string;
  image_url: string;
  drink_name: string;
  category: string;
  taste_tags: TasteTag[];
  description: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  profiles?: Profile;
  is_liked?: boolean;
}

/** Explorer collectible card (stored in character_cards table) */
export interface ExplorerItem {
  id: string;
  name: string;
  /** Human-readable explorer-themed name */
  display_name: string | null;
  alcohol_type: AlcoholType;
  rarity: Rarity;
  card_category: CardCategory;
  image_url: string;
  description: string | null;
  flavor_notes: string | null;
  story: string | null;
  region: string | null;
  pairing_suggestions: string | null;
  created_at: string;
}

/** Legacy alias so existing imports still compile */
export type CharacterCard = ExplorerItem;

export interface UserCollection {
  id: string;
  user_id: string;
  card_id: string;
  acquired_at: string;
  character_cards?: ExplorerItem;
}

export interface Preference {
  id: string;
  user_id: string;
  drink_type: string;
  preference_score: -1 | 1;
  created_at: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  mission_type: string;
  target_count: number;
  reward_type: string;
  reward_amount: number;
  is_daily: boolean;
  created_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlock_criteria: string;
  badge_icon: string | null;
  created_at: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  achievements?: Achievement;
}

export interface UserMission {
  id: string;
  user_id: string;
  mission_id: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
  reset_date: string;
  created_at: string;
  missions?: Mission;
}

export interface Like {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at: string;
  profiles?: Profile;
}

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface DailyStats {
  id: string;
  user_id: string;
  stat_date: string;
  posts_count: number;
  rewarded_posts_count: number;
  xp_earned: number;
  is_rest_day: boolean;
  created_at: string;
}

export interface GachaHistory {
  id: string;
  user_id: string;
  reward_type: string;
  reward_id: string | null;
  rarity: Rarity | null;
  created_at: string;
}

export interface Bar {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  specialties: string[];
  alcohol_types: AlcoholType[];
  created_at: string;
}

// Explorer titles
export interface ExplorerTitle {
  id: string;
  label: string;
  description: string;
  earned: boolean;
}

// API types
export interface DrinkSuggestion {
  name: string;
  type: string;
  alcoholType: AlcoholType;
  confidence: number;
  category?: DrinkCategory;
}

export interface DiscoveryPackResult {
  type: 'card' | 'badge' | 'decoration' | 'avatar' | 'xp';
  rarity: Rarity;
  item?: ExplorerItem;
  amount?: number;
  name?: string;
}

/** Legacy alias */
export type GachaReward = DiscoveryPackResult;
