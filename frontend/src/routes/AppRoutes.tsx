import { Route, Routes } from 'react-router';

import { ROUTE_PATHS } from '../constants/routePaths';
import { AppLayout } from '../layouts/AppLayout';
import { PageLoader } from '../layouts/PageLoader';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { lazyPage } from './lazyPage';
import { SessionRoutes } from './SessionRoutes';

/** Each page loads when someone opens it, so the app starts sooner on a phone. */
const AddGamePage = lazyPage(() => import('../pages/AddGamePage'), 'AddGamePage');
const EditGamePage = lazyPage(() => import('../pages/EditGamePage'), 'EditGamePage');
const EditMatchPage = lazyPage(() => import('../pages/EditMatchPage'), 'EditMatchPage');
const ForgotPasswordPage = lazyPage(
  () => import('../pages/ForgotPasswordPage'),
  'ForgotPasswordPage',
);
const GameConfirmationsPage = lazyPage(
  () => import('../pages/GameConfirmationsPage'),
  'GameConfirmationsPage',
);
const GameDetailsPage = lazyPage(() => import('../pages/GameDetailsPage'), 'GameDetailsPage');
const GamesPage = lazyPage(() => import('../pages/GamesPage'), 'GamesPage');
const GroupPage = lazyPage(() => import('../pages/GroupPage'), 'GroupPage');
const GroupsPage = lazyPage(() => import('../pages/GroupsPage'), 'GroupsPage');
const GuestInvitationPage = lazyPage(
  () => import('../pages/GuestInvitationPage'),
  'GuestInvitationPage',
);
const JoinGroupPage = lazyPage(() => import('../pages/JoinGroupPage'), 'JoinGroupPage');
const LoginPage = lazyPage(() => import('../pages/LoginPage'), 'LoginPage');
const MatchesPage = lazyPage(() => import('../pages/MatchesPage'), 'MatchesPage');
const MatchPage = lazyPage(() => import('../pages/MatchPage'), 'MatchPage');
const ProfilePage = lazyPage(() => import('../pages/ProfilePage'), 'ProfilePage');
const RankingsPage = lazyPage(() => import('../pages/RankingsPage'), 'RankingsPage');
const RecordMatchPage = lazyPage(() => import('../pages/RecordMatchPage'), 'RecordMatchPage');
const RegisterPage = lazyPage(() => import('../pages/RegisterPage'), 'RegisterPage');
const ResetPasswordPage = lazyPage(() => import('../pages/ResetPasswordPage'), 'ResetPasswordPage');
const StatisticsPage = lazyPage(() => import('../pages/StatisticsPage'), 'StatisticsPage');
const SuggestionsPage = lazyPage(() => import('../pages/SuggestionsPage'), 'SuggestionsPage');

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PageLoader />}>
        <Route path={ROUTE_PATHS.joinGroup} element={<JoinGroupPage />} />
        <Route path={ROUTE_PATHS.guestInvitation} element={<GuestInvitationPage />} />
        <Route path={ROUTE_PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route element={<SessionRoutes audience="guests" />}>
          <Route path={ROUTE_PATHS.login} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.register} element={<RegisterPage />} />
          <Route path={ROUTE_PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        </Route>
      </Route>
      <Route element={<SessionRoutes audience="members" />}>
        <Route element={<AppLayout />}>
          <Route path={ROUTE_PATHS.home} element={<HomePage />} />
          <Route path={ROUTE_PATHS.games} element={<GamesPage />} />
          <Route path={ROUTE_PATHS.gameDetails} element={<GameDetailsPage />} />
          <Route path={ROUTE_PATHS.addGame} element={<AddGamePage />} />
          <Route path={ROUTE_PATHS.gameConfirmations} element={<GameConfirmationsPage />} />
          <Route path={ROUTE_PATHS.editGame} element={<EditGamePage />} />
          <Route path={ROUTE_PATHS.matches} element={<MatchesPage />} />
          <Route path={ROUTE_PATHS.recordMatch} element={<RecordMatchPage />} />
          <Route path={ROUTE_PATHS.matchDetails} element={<MatchPage />} />
          <Route path={ROUTE_PATHS.editMatch} element={<EditMatchPage />} />
          <Route path={ROUTE_PATHS.groups} element={<GroupsPage />} />
          <Route path={ROUTE_PATHS.groupDetails} element={<GroupPage />} />
          <Route path={ROUTE_PATHS.suggestions} element={<SuggestionsPage />} />
          <Route path={ROUTE_PATHS.rankings} element={<RankingsPage />} />
          <Route path={ROUTE_PATHS.statistics} element={<StatisticsPage />} />
          <Route path={ROUTE_PATHS.profile} element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
