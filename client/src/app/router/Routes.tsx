import { createBrowserRouter, Navigate } from 'react-router';
import App from '../layout/App';
import Dashboard from '../../features/shows/Dashboard';
import ExplorePage from '../../features/discover/ExplorePage';
import ShowDetails from '../../features/shows/ShowDetails';
import StatsPage from '../../features/stats/StatsPage';
import HomePage from '../../features/home/HomePage';
import NotFound from '../../features/errors/NotFound';
import ServerError from '../../features/errors/ServerError';
import LoginForm from '../../features/account/LoginForm';
import RegisterForm from '../../features/account/RegisterForm';
import VerifyEmailPage from '../../features/account/VerifyEmailPage';
import RequireAuth from './RequireAuth';
import ProfilePage from '../../features/profiles/ProfilePage';
import AiAssistantsPage from '../../features/ai/AiAssistantsPage';
import OAuthAuthorizePage from '../../features/ai/OAuthAuthorizePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { path: 'dashboard', element: <Dashboard /> },
          { path: 'explore', element: <ExplorePage /> },
          { path: 'shows/:id', element: <ShowDetails /> },
          { path: 'stats', element: <StatsPage /> },
          { path: 'ai', element: <AiAssistantsPage /> },
          { path: 'profiles/:id', element: <ProfilePage /> },
        ],
      },
      { path: '', element: <HomePage /> },
      { path: 'oauth/authorize', element: <OAuthAuthorizePage /> },
      { path: 'not-found', element: <NotFound /> },
      { path: 'server-error', element: <ServerError /> },
      { path: 'login', element: <LoginForm /> },
      { path: 'register', element: <RegisterForm /> },
      { path: 'verify-email', element: <VerifyEmailPage /> },
      { path: '*', element: <Navigate replace to="/not-found" /> },
    ],
  },
]);
