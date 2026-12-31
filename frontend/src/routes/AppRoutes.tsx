import { Route, Routes } from 'react-router';

import { ROUTE_PATHS } from '../constants/routePaths';
import { AppLayout } from '../layouts/AppLayout';
import { AddGamePage } from '../pages/AddGamePage';
import { ComingSoonPage } from '../pages/ComingSoonPage';
import { EditGamePage } from '../pages/EditGamePage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { GameDetailsPage } from '../pages/GameDetailsPage';
import { GamesPage } from '../pages/GamesPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RegisterPage } from '../pages/RegisterPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { SessionRoutes } from './SessionRoutes';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path={ROUTE_PATHS.home} element={<HomePage />} />
        <Route path={ROUTE_PATHS.games} element={<GamesPage />} />
        <Route path={ROUTE_PATHS.gameDetails} element={<GameDetailsPage />} />
        <Route path={ROUTE_PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route element={<SessionRoutes audience="guests" />}>
          <Route path={ROUTE_PATHS.login} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.register} element={<RegisterPage />} />
          <Route path={ROUTE_PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        </Route>
        <Route element={<SessionRoutes audience="members" />}>
          <Route path={ROUTE_PATHS.addGame} element={<AddGamePage />} />
          <Route path={ROUTE_PATHS.editGame} element={<EditGamePage />} />
          <Route
            path={ROUTE_PATHS.recordMatch}
            element={
              <ComingSoonPage
                title="Registrar partida"
                description="Muy pronto podrás anotar qué jugaste, con quién y quién ganó."
              />
            }
          />
          <Route
            path={ROUTE_PATHS.groups}
            element={
              <ComingSoonPage
                title="Tus grupos"
                description="Muy pronto podrás compartir tus juegos con tu pareja o tus amigos."
              />
            }
          />
          <Route path={ROUTE_PATHS.profile} element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
