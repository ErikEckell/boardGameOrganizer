import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';

import { getErrorMessage } from '../../api/httpClient';
import { EntityCard } from '../../components/EntityCard';
import { PagedContent } from '../../components/PagedContent';
import { COVER_CARD_COLUMN_SPANS, ResponsiveGrid } from '../../components/ResponsiveGrid';
import { usePageNumber } from '../../hooks/usePageNumber';
import { formatGameDetails } from './formatGameDetails';
import { getGamePath } from './gameLinks';
import type { GameSummary } from './gameTypes';
import { TargetListButtons } from './TargetListButtons';
import { useChangeGameList } from './useGameMutations';

/** As many as in each page of BoardGameGeek. */
const GAMES_PER_PAGE = 8;

interface CatalogGamesProps {
  games: readonly GameSummary[];
  search: string;
  query: { hasNextPage: boolean; fetchNextPage: () => Promise<unknown> };
  onAdded: (game: GameSummary) => void;
}

/** Games that someone already added, in pages, to save them in a list. */
export function CatalogGames({ games, search, query, onAdded }: CatalogGamesProps) {
  const [page, openPage] = usePageNumber(search);
  const changeGameList = useChangeGameList();
  const pageCount = Math.ceil(games.length / GAMES_PER_PAGE);

  return (
    <Stack spacing={2}>
      {changeGameList.isError ? (
        <Alert severity="error">{getErrorMessage(changeGameList.error)}</Alert>
      ) : null}
      <PagedContent
        label="Páginas de Meeplario"
        page={page}
        pageCount={pageCount}
        onPageChange={(newPage) => {
          openPage(newPage);
          // The rest of a long catalog loads before the person gets there.
          if (newPage === pageCount && query.hasNextPage) {
            void query.fetchNextPage();
          }
        }}
      >
        <ResponsiveGrid columnSpans={COVER_CARD_COLUMN_SPANS}>
          {games.slice((page - 1) * GAMES_PER_PAGE, page * GAMES_PER_PAGE).map((game) => (
            <EntityCard
              key={game.id}
              title={game.name}
              subtitle={game.year_published === null ? null : String(game.year_published)}
              details={formatGameDetails(game)}
              imageUrl={game.thumbnail_url}
              coverPosition="top"
              to={getGamePath(game.id)}
              actions={
                <TargetListButtons
                  gameName={game.name}
                  isInCollection={game.is_in_collection}
                  isInWishlist={game.is_in_wishlist}
                  isSaving={changeGameList.isPending}
                  onChoose={(gameList) => {
                    changeGameList.mutate(
                      { gameId: game.id, gameList, isIncluded: true },
                      {
                        onSuccess: () => {
                          onAdded(game);
                        },
                      },
                    );
                  }}
                />
              }
            />
          ))}
        </ResponsiveGrid>
      </PagedContent>
    </Stack>
  );
}
