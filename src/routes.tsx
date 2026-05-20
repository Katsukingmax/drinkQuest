import { Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import CreatePostPage from './pages/CreatePostPage';
import SocialSwipePage from './pages/SocialSwipePage';
import PreferencesPage from './pages/PreferencesPage';
import CollectionPage from './pages/CollectionPage';
import GachaPage from './pages/GachaPage';
import ProfilePage from './pages/ProfilePage';
import MissionsPage from './pages/MissionsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import SettingsPage from './pages/SettingsPage';
import type { ReactNode } from 'react';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. Has no effect when RouteGuard is not in use. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  {
    name: 'Landing',
    path: '/',
    element: <LandingPage />,
    public: true,
  },
  {
    name: 'Login',
    path: '/login',
    element: <LoginPage />,
    public: true,
  },
  {
    name: 'Discover',
    path: '/discover',
    element: <SocialSwipePage />,
    public: true,
  },
  {
    name: 'Log a Pour',
    path: '/create',
    element: <CreatePostPage />,
    // login required
  },
  {
    name: "Explorer's Journal",
    path: '/collection',
    element: <CollectionPage />,
    public: true,
  },
  {
    name: 'Missions',
    path: '/missions',
    element: <MissionsPage />,
    public: true,
  },
  {
    name: 'Bar Guide',
    path: '/recommendations',
    element: <RecommendationsPage />,
    public: true,
  },
  {
    name: 'Profile',
    path: '/profile',
    element: <ProfilePage />,
    // login required
  },
  {
    name: 'Settings',
    path: '/settings',
    element: <SettingsPage />,
    // login required
  },
  // Accessible via Settings only — not in sidebar
  {
    name: 'Palate',
    path: '/preferences',
    element: <PreferencesPage />,
    // login required
  },
  // Discovery Pack still reachable
  {
    name: 'Discovery Pack',
    path: '/gacha',
    element: <GachaPage />,
    // login required
  },
  // Legacy /swipe redirect
  {
    name: 'SwipeRedirect',
    path: '/swipe',
    element: <Navigate to="/discover" replace />,
    public: true,
  },
];
