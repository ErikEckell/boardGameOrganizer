import { Route, Routes } from 'react-router';

import { ROUTE_PATHS } from '../constants/routePaths';
import { AppLayout } from '../layouts/AppLayout';
import { ComingSoonPage } from '../pages/ComingSoonPage';
import { GamesPage } from '../pages/GamesPage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path={ROUTE_PATHS.home} element={<HomePage />} />
        <Route path={ROUTE_PATHS.games} element={<GamesPage />} />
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
        <Route
          path={ROUTE_PATHS.profile}
          element={
            <ComingSoonPage
              title="Tu perfil"
              description="Muy pronto podrás crear tu cuenta y ver tus estadísticas."
            />
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
