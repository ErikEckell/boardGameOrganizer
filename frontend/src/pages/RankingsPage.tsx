import Stack from '@mui/material/Stack';
import { useSearchParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { CoverImage } from '../components/CoverImage';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { RankedList } from '../components/RankedList';
import { SelectField } from '../components/SelectField';
import { getGamePath } from '../features/games/gameLinks';
import { useGroups } from '../features/groups/useGroups';
import { formatAverage, formatReviewCount } from '../features/reviews/formatReview';
import {
  GLOBAL_RANKING,
  PERSONAL_RANKING,
  type RankingScope,
  useRanking,
} from '../features/reviews/useReviews';
import { parseId } from '../routes/useNumericParameter';

const RANKED_COVER_SIZE = 44;
const SCOPE_PARAMETER = 'of';
const SCOPE_HELP_TEXTS = {
  [PERSONAL_RANKING]: 'Según tus notas.',
  [GLOBAL_RANKING]: 'Según todas las reseñas. Cuantas más tiene un juego, más pesa su nota.',
};

function readScope(text: string | null): RankingScope {
  if (text === GLOBAL_RANKING) {
    return GLOBAL_RANKING;
  }
  return parseId(text ?? '') || PERSONAL_RANKING;
}

export function RankingsPage() {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const { data: groups = [] } = useGroups();
  const requestedScope = readScope(searchParameters.get(SCOPE_PARAMETER));
  const isUnknownGroup =
    typeof requestedScope === 'number' && !groups.some(({ id }) => id === requestedScope);
  const scope = isUnknownGroup ? PERSONAL_RANKING : requestedScope;
  const rankingQuery = useRanking(scope);

  return (
    <PageContainer title="Rankings">
      <Stack spacing={3} sx={{ maxWidth: 'sm' }}>
        <SelectField
          label="Ranking de"
          options={[
            { value: PERSONAL_RANKING, label: 'Mis notas' },
            { value: GLOBAL_RANKING, label: 'Todas las personas' },
            ...groups.map(({ id, name }) => ({ value: String(id), label: name })),
          ]}
          value={String(scope)}
          helperText={
            typeof scope === 'number' ? 'Según las notas del grupo.' : SCOPE_HELP_TEXTS[scope]
          }
          onChange={(selectedScope) => {
            setSearchParameters(
              selectedScope === PERSONAL_RANKING ? {} : { [SCOPE_PARAMETER]: selectedScope },
              { replace: true },
            );
          }}
        />
        <QueryStateBoundary
          query={rankingQuery}
          loadingLabel="Cargando el ranking"
          errorMessage={getErrorMessage(rankingQuery.error)}
        >
          {(rankedGames) =>
            rankedGames.length === 0 ? (
              <EmptyState
                title="Aún no hay notas"
                description="Abre un juego que tengas y escribe una reseña."
              />
            ) : (
              <RankedList
                label="Ranking de juegos"
                items={rankedGames.map(({ position, game, average_rating, review_count }) => ({
                  key: game.id,
                  position,
                  name: game.name,
                  value: formatAverage(average_rating),
                  illustration: (
                    <CoverImage
                      name={game.name}
                      imageUrl={game.thumbnail_url}
                      size={RANKED_COVER_SIZE}
                    />
                  ),
                  to: getGamePath(game.id),
                  ...(scope === PERSONAL_RANKING
                    ? {}
                    : { detail: formatReviewCount(review_count) }),
                }))}
              />
            )
          }
        </QueryStateBoundary>
      </Stack>
    </PageContainer>
  );
}
