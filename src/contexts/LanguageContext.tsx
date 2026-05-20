import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';

/* ── Supported languages ── */
export type Lang = 'en' | 'ja';

/* ── Translation dictionary ── */
const translations: Record<Lang, Record<string, string>> = {
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.create': 'Log a Pour',
    'nav.discover': 'Discover',
    'nav.palate': 'Palate',
    'nav.collection': "Explorer's Journal",
    'nav.gacha': 'Discovery Pack',
    'nav.profile': 'Profile',
    'nav.missions': 'Missions',
    'nav.recommendations': 'Bar Guide',
    'nav.settings': 'Settings',
    'nav.signout': 'Sign Out',
    // Settings
    'settings.title': 'Settings',
    'settings.subtitle': 'Manage your account and preferences',
    'settings.account': 'Account',
    'settings.username': 'Username',
    'settings.role': 'Role',
    'settings.notifications': 'Notifications',
    'settings.notifications.soon': 'Notification preferences coming soon',
    'settings.privacy': 'Privacy',
    'settings.privacy.soon': 'Privacy settings coming soon',
    'settings.language': 'Language',
    'settings.language.subtitle': 'Choose your preferred display language',
    'settings.responsible': 'Responsible Drinking',
    'settings.responsible.desc': 'DrinkQuest promotes responsible drinking. Remember to:',
    'settings.responsible.1': 'Drink in moderation',
    'settings.responsible.2': 'Never drink and drive',
    'settings.responsible.3': 'Stay hydrated',
    'settings.responsible.4': 'Take rest days',
    'settings.signout': 'Sign Out',
    'settings.saved': 'Language updated',
    // Common stats
    'common.level': 'Level',
    'common.xp': 'Total XP',
    'common.streak': 'Day Streak',
    'common.posts': 'Pours',
    'common.discoveries': 'Discoveries',
    'common.achievements': 'Achievements',
    'common.pours': 'Pours Left',
    'common.unknown': 'Unknown',
    'common.loading': 'Loading…',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    // Feed / Home
    'home.title': 'The Feed',
    'home.subtitle': 'Explore what the night poured',
    'home.tab.recommended': 'For You',
    'home.tab.following': 'Following',
    'home.empty.following': "You're not following anyone yet.\nDiscover people in the For You tab.",
    'home.empty.posts': 'No pours yet',
    'home.cta.discover': 'Explore',
    'home.official': 'Official',
    'home.comments.empty': 'Be the first to comment',
    'home.comments.placeholder': 'Add a comment…',
    'home.error.load': 'Failed to load posts',
    'home.error.following': 'Failed to load following feed',
    'home.error.comment': 'Could not post comment',
    'home.success.comment': 'Comment posted',
    // Create Post
    'create.title': 'Capture the Night',
    'create.subtitle': 'Remember the pour',
    'create.photo': 'Photo',
    'create.photo.change': 'Change Photo',
    'create.photo.tap': 'Tap to add a photo',
    'create.photo.source': 'Camera roll or camera',
    'create.photo.ai': 'AI reading…',
    'create.ai.suggestions': 'AI suggestions — tap to apply',
    'create.drinkname': 'Drink Name',
    'create.drinkname.placeholder': 'e.g. Old Fashioned',
    'create.category': 'Category',
    'create.tags': 'Taste Tags',
    'create.tags.optional': '(optional)',
    'create.notes': 'Notes',
    'create.notes.optional': '(optional)',
    'create.notes.placeholder': 'What made this one special…',
    'create.submit': 'Log the Pour',
    'create.submitting': 'Logging…',
    'create.error.required': 'Photo, drink name and category are required',
    'create.error.photo': 'Could not process image',
    'create.error.submit': 'Could not log pour',
    'create.success.xp': 'Pour logged — XP and card earned',
    'create.success.basic': 'Pour logged — XP earned',
    'create.success.limit': 'Logged (daily reward cap reached)',
    // Login
    'login.tagline': 'The night, discovered.',
    'login.apple': 'Sign in with Apple',
    'login.google': 'Sign in with Google',
    'login.or': 'or',
    'login.username.expand': 'Continue with username',
    'login.username.label': 'Username',
    'login.password.label': 'Password',
    'login.age.label': 'Age',
    'login.age.hint': 'You must be 21 or older',
    'login.terms': 'I agree to the Terms of Service and Privacy Policy. DrinkQuest is for adults 21+ and promotes responsible drinking.',
    'login.signin': 'Sign In',
    'login.signup': 'Create Account',
    'login.switch.signup': "Don't have an account? Sign up",
    'login.switch.signin': 'Already have an account? Sign in',
    'login.guest': 'Continue as guest',
    'login.error.required': 'Please fill in all fields',
    'login.error.age': 'You must be 21 or older',
    'login.error.terms': 'Please agree to the Terms of Service',
    'login.success.in': 'Welcome back',
    'login.success.up': 'Account created',
    // Palate
    'palate.title': 'Palate',
    'palate.subtitle': 'Shape your taste profile',
    'palate.progress': 'Progress',
    'palate.complete': 'Your taste profile has been updated',
    'palate.done.title': 'Taste Profile Complete',
    'palate.done.subtitle': 'Your palate has been calibrated',
    'palate.done.cta': 'See My Recommendations',
    // Swipe / Discover
    'swipe.title': 'Discover',
    'swipe.subtitle': "Explore the community's pours",
    'swipe.empty': 'Nothing new to discover right now',
    'swipe.done': "You've seen everything for now",
    'swipe.loading': 'Loading pours…',
    // Collection
    'collection.title': "Explorer's Journal",
    'collection.subtitle': 'Your drink history',
    'collection.empty': 'No pours logged yet',
    'collection.empty.sub': 'Capture your first drink tonight',
    // Gacha
    'gacha.title': 'Discovery Pack',
    'gacha.subtitle': 'Unlock your next obsession',
    // Profile
    'profile.title': 'Profile',
    'profile.follow': 'Follow',
    'profile.following': 'Following',
    'profile.followers': 'Followers',
    'profile.posts': 'Pours',
    'profile.edit': 'Edit Profile',
    // Missions
    'missions.title': 'Missions',
    'missions.subtitle': 'Challenges to sharpen your palate',
    'missions.empty': 'No active missions',
    // Recommendations
    'recommendations.title': 'Bar Guide',
    'recommendations.subtitle': 'Find your next night out',
    'recommendations.empty': 'No bars in the guide yet',
    'recommendations.maps': 'Maps',
    // Login prompt modal
    'modal.login.title': 'Sign in to continue',
    'modal.login.desc': 'Join DrinkQuest to like, comment, and log your pours.',
    'modal.login.cta': 'Sign In / Create Account',
    'modal.login.later': 'Maybe later',
  },
  ja: {
    // Navigation
    'nav.home': 'ホーム',
    'nav.create': '記録する',
    'nav.discover': 'ディスカバー',
    'nav.palate': 'パレット',
    'nav.collection': '探索ジャーナル',
    'nav.gacha': 'ディスカバリーパック',
    'nav.profile': 'プロフィール',
    'nav.missions': 'ミッション',
    'nav.recommendations': 'バーガイド',
    'nav.settings': '設定',
    'nav.signout': 'サインアウト',
    // Settings
    'settings.title': '設定',
    'settings.subtitle': 'アカウントと設定を管理',
    'settings.account': 'アカウント',
    'settings.username': 'ユーザー名',
    'settings.role': 'ロール',
    'settings.notifications': '通知',
    'settings.notifications.soon': '通知設定は近日公開予定',
    'settings.privacy': 'プライバシー',
    'settings.privacy.soon': 'プライバシー設定は近日公開予定',
    'settings.language': '言語',
    'settings.language.subtitle': '表示言語を選択してください',
    'settings.responsible': '節度ある飲酒',
    'settings.responsible.desc': 'DrinkQuestは責任ある飲酒習慣を推進しています。',
    'settings.responsible.1': '適度な量を守る',
    'settings.responsible.2': '飲酒運転は絶対にしない',
    'settings.responsible.3': '水分補給を忘れずに',
    'settings.responsible.4': '休肝日を設ける',
    'settings.signout': 'サインアウト',
    'settings.saved': '言語を変更しました',
    // Common stats
    'common.level': 'レベル',
    'common.xp': '合計XP',
    'common.streak': '連続日数',
    'common.posts': '投稿数',
    'common.discoveries': '発見数',
    'common.achievements': 'アチーブメント',
    'common.pours': '残りプル',
    'common.unknown': '不明',
    'common.loading': '読み込み中…',
    'common.cancel': 'キャンセル',
    'common.save': '保存',
    // Feed / Home
    'home.title': 'フィード',
    'home.subtitle': '今夜のドリンクを発見しよう',
    'home.tab.recommended': 'おすすめ',
    'home.tab.following': 'フォロー中',
    'home.empty.following': 'まだフォローしていません。\nおすすめタブを見てみましょう。',
    'home.empty.posts': '投稿がありません',
    'home.cta.discover': 'おすすめを見る',
    'home.official': '公式',
    'home.comments.empty': '最初のコメントを投稿しよう',
    'home.comments.placeholder': 'コメントを追加…',
    'home.error.load': '投稿の読み込みに失敗しました',
    'home.error.following': 'フォロー中の読み込みに失敗しました',
    'home.error.comment': 'コメントの投稿に失敗しました',
    'home.success.comment': 'コメントを投稿しました',
    // Create Post
    'create.title': 'ナイトを記録する',
    'create.subtitle': 'ドリンクの記憶を残そう',
    'create.photo': '写真',
    'create.photo.change': '写真を変更',
    'create.photo.tap': 'タップして写真を選択',
    'create.photo.source': 'カメラロールまたはカメラ',
    'create.photo.ai': 'AIが認識中…',
    'create.ai.suggestions': 'AI候補 — タップして適用',
    'create.drinkname': 'ドリンク名',
    'create.drinkname.placeholder': '例：オールドファッション',
    'create.category': 'カテゴリ',
    'create.tags': 'テイストタグ',
    'create.tags.optional': '(任意)',
    'create.notes': 'メモ',
    'create.notes.optional': '(任意)',
    'create.notes.placeholder': 'このドリンクについて…',
    'create.submit': '投稿する',
    'create.submitting': '投稿中…',
    'create.error.required': '写真・ドリンク名・カテゴリは必須です',
    'create.error.photo': '画像処理に失敗しました',
    'create.error.submit': '投稿に失敗しました',
    'create.success.xp': '投稿完了！XPとカードを獲得しました',
    'create.success.basic': '投稿完了！XPを獲得しました',
    'create.success.limit': '投稿しました（本日の報酬上限に達しています）',
    // Login
    'login.tagline': '夜を、発見する。',
    'login.apple': 'Appleでサインイン',
    'login.google': 'Googleでサインイン',
    'login.or': 'または',
    'login.username.expand': 'ユーザー名で続ける',
    'login.username.label': 'ユーザー名',
    'login.password.label': 'パスワード',
    'login.age.label': '年齢',
    'login.age.hint': '21歳以上である必要があります',
    'login.terms': '利用規約とプライバシーポリシーに同意します。DrinkQuestは21歳以上向けです。',
    'login.signin': 'ログイン',
    'login.signup': 'アカウント作成',
    'login.switch.signup': 'アカウントをお持ちでないですか？ 登録する',
    'login.switch.signin': 'すでにアカウントをお持ちですか？ ログイン',
    'login.guest': 'ゲストとして探索する',
    'login.error.required': 'すべての項目を入力してください',
    'login.error.age': '21歳以上である必要があります',
    'login.error.terms': '利用規約に同意してください',
    'login.success.in': 'ログインしました',
    'login.success.up': 'アカウントを作成しました',
    // Palate
    'palate.title': 'パレット',
    'palate.subtitle': 'あなたの味覚プロファイルを作ろう',
    'palate.progress': '進捗',
    'palate.complete': '味覚プロファイルを更新しました',
    'palate.done.title': '味覚プロファイル完成',
    'palate.done.subtitle': 'パレットが設定されました',
    'palate.done.cta': 'おすすめを見る',
    // Swipe / Discover
    'swipe.title': 'ディスカバー',
    'swipe.subtitle': 'コミュニティのドリンクを探索',
    'swipe.empty': '今は新しい投稿がありません',
    'swipe.done': 'すべて確認しました',
    'swipe.loading': '投稿を読み込み中…',
    // Collection
    'collection.title': '探索ジャーナル',
    'collection.subtitle': 'ドリンクの記録',
    'collection.empty': 'まだ記録がありません',
    'collection.empty.sub': '今夜最初のドリンクを記録しよう',
    // Gacha
    'gacha.title': 'ディスカバリーパック',
    'gacha.subtitle': '次の一杯を発見しよう',
    // Profile
    'profile.title': 'プロフィール',
    'profile.follow': 'フォロー',
    'profile.following': 'フォロー中',
    'profile.followers': 'フォロワー',
    'profile.posts': '投稿',
    'profile.edit': 'プロフィール編集',
    // Missions
    'missions.title': 'ミッション',
    'missions.subtitle': 'パレットを鍛えるチャレンジ',
    'missions.empty': 'アクティブなミッションなし',
    // Recommendations
    'recommendations.title': 'バーガイド',
    'recommendations.subtitle': '今夜の行き先を見つけよう',
    'recommendations.empty': 'おすすめのバーはまだありません',
    'recommendations.maps': 'マップ',
    // Login prompt modal
    'modal.login.title': 'サインインが必要です',
    'modal.login.desc': 'DrinkQuestに参加して、いいね・コメント・記録を楽しもう。',
    'modal.login.cta': 'サインイン / 登録',
    'modal.login.later': '後で',
  },
};

/* ── Context type ── */
interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const { profile } = useAuth();

  // Sync language from profile on login
  useEffect(() => {
    if (profile?.language && (profile.language === 'en' || profile.language === 'ja')) {
      setLangState(profile.language as Lang);
    }
  }, [profile]);

  const setLang = useCallback(async (newLang: Lang) => {
    setLangState(newLang);
    if (profile?.id) {
      await supabase.from('profiles').update({ language: newLang }).eq('id', profile.id);
    }
  }, [profile]);

  const t = useCallback((key: string): string => {
    return translations[lang][key] ?? translations['en'][key] ?? key;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
