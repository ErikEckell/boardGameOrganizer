import { Route, Routes } from 'react-router';

import { ROUTE_PATHS } from '../constants/routePaths';
import { AppLayout } from '../layouts/AppLayout';
import { AddGamePage } from '../pages/AddGamePage';
import { EditGamePage } from '../pages/EditGamePage';
import { EditMatchPage } from '../pages/EditMatchPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { GameConfirmationsPage } from '../pages/GameConfirmationsPage';
import { GameDetailsPage } from '../pages/GameDetailsPage';
import { GamesPage } from '../pages/GamesPage';
import { GroupPage } from '../pages/GroupPage';
import { GroupsPage } from '../pages/GroupsPage';
import { GuestInvitationPage } from '../pages/GuestInvitationPage';
import { HomePage } from '../pages/HomePage';
import { JoinGroupPage } from '../pages/JoinGroupPage';
import { LoginPage } from '../pages/LoginPage';
import { MatchesPage } from '../pages/MatchesPage';
import { MatchPage } from '../pages/MatchPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RankingsPage } from '../pages/RankingsPage';
import { RecordMatchPage } from '../pages/RecordMatchPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { StatisticsPage } from '../pages/StatisticsPage';
import { SuggestionsPage } from '../pages/SuggestionsPage';
import { SessionRoutes } from './SessionRoutes';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path={ROUTE_PATHS.home} element={<HomePage />} />
        <Route path={ROUTE_PATHS.games} element={<GamesPage />} />
        <Route path={ROUTE_PATHS.gameDetails} element={<GameDetailsPage />} />
        <Route path={ROUTE_PATHS.joinGroup} element={<JoinGroupPage />} />
        <Route path={ROUTE_PATHS.guestInvitation} element={<GuestInvitationPage />} />
        <Route path={ROUTE_PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route element={<SessionRoutes audience="guests" />}>
          <Route path={ROUTE_PATHS.login} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.register} element={<RegisterPage />} />
          <Route path={ROUTE_PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        </Route>
        <Route element={<SessionRoutes audience="members" />}>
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
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
