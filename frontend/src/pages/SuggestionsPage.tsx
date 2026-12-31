import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { NumberField, parseOptionalNumber } from '../components/NumberField';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { SelectField } from '../components/SelectField';
import { GAME_DIFFICULTY_OPTIONS, MATCH_MODE_OPTIONS } from '../features/games/formatGameDetails';
import { GameCard } from '../features/games/GameCard';
import { GAME_LIST_LABELS } from '../features/games/gameLists';
import type { GameDifficulty, MatchMode } from '../features/games/gameTypes';
import { formatGameOwners } from '../features/groups/formatGroup';
import { SUGGESTIONS_GROUP_PARAMETER } from '../features/groups/groupLinks';
import { useGameSuggestions, useGroups } from '../features/groups/useGroups';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const OWN_GAMES = 'own';
const PLAYERS_DIGITS = 3;
const MINUTES_DIGITS = 4;
const HALF_WIDTH_COLUMNS = 6;
const SELECT_COLUMNS = { xs: 12, sm: HALF_WIDTH_COLUMNS };

const MODE_OPTIONS: readonly { value: MatchMode | 'any'; label: string }[] = [
  { value: 'any', label: 'De cualquier forma' },
  ...MATCH_MODE_OPTIONS,
];

const DIFFICULTY_OPTIONS: readonly { value: GameDifficulty | 'any'; label: string }[] = [
  { value: 'any', label: 'Cualquiera' },
  ...GAME_DIFFICULTY_OPTIONS,
];
const DIFFICULTY_HELP_TEXT = 'También aparecen los juegos sin dificultad conocida.';

/** Zero cannot be right, so it counts as not filled in. */
function parsePositiveNumber(text: string): number | null {
  return parseOptionalNumber(text) || null;
}

export function SuggestionsPage() {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const { data: groups = [] } = useGroups();
  const [playersText, setPlayersText] = useState('');
  const [minutesText, setMinutesText] = useState('');
  const [mode, setMode] = useState<MatchMode | 'any'>('any');
  const [difficulty, setDifficulty] = useState<GameDifficulty | 'any'>('any');
  const [chosenGameId, setChosenGameId] = useState<number | null>(null);

  const requestedGroup = searchParameters.get(SUGGESTIONS_GROUP_PARAMETER);
  const groupId = groups.find(({ id }) => String(id) === requestedGroup)?.id ?? null;
  const suggestionsQuery = useGameSuggestions({
    groupId,
    players: parsePositiveNumber(useDebouncedValue(playersText)),
    minutes: parsePositiveNumber(useDebouncedValue(minutesText)),
    mode: mode === 'any' ? null : mode,
    difficulty: difficulty === 'any' ? null : difficulty,
  });
  const chosenGame = suggestionsQuery.data?.find(({ id }) => id === chosenGameId);

  function chooseAtRandom() {
    const games = suggestionsQuery.data ?? [];
    // Pressing again always changes the game, unless there is only one.
    const candidates = games.length > 1 ? games.filter(({ id }) => id !== chosenGameId) : games;
    const position = Math.floor(Math.random() * candidates.length);
    setChosenGameId(candidates[position]?.id ?? null);
  }

  return (
    <PageContainer title="¿Qué jugamos hoy?">
      <Stack spacing={2} sx={{ marginBottom: 3 }}>
        <SelectField
          label="Juegos de"
          options={[
            { value: OWN_GAMES, label: GAME_LIST_LABELS.collection },
            ...groups.map(({ id, name }) => ({ value: String(id), label: name })),
          ]}
          value={groupId === null ? OWN_GAMES : String(groupId)}
          onChange={(selectedSource) => {
            setSearchParameters(
              selectedSource === OWN_GAMES ? {} : { [SUGGESTIONS_GROUP_PARAMETER]: selectedSource },
              { replace: true },
            );
          }}
        />
        <Grid container spacing={2}>
          <Grid size={HALF_WIDTH_COLUMNS}>
            <NumberField
              name="players"
              label="¿Cuántos son?"
              value={playersText}
              errorMessage={undefined}
              onValueChange={setPlayersText}
              maximumDigits={PLAYERS_DIGITS}
            />
          </Grid>
          <Grid size={HALF_WIDTH_COLUMNS}>
            <NumberField
              name="minutes"
              label="Minutos que tienen"
              value={minutesText}
              errorMessage={undefined}
              onValueChange={setMinutesText}
              maximumDigits={MINUTES_DIGITS}
            />
          </Grid>
          <Grid size={SELECT_COLUMNS}>
            <SelectField
              label="Cómo se juega"
              options={MODE_OPTIONS}
              value={mode}
              onChange={setMode}
            />
          </Grid>
          <Grid size={SELECT_COLUMNS}>
            <SelectField
              label="Dificultad"
              options={DIFFICULTY_OPTIONS}
              value={difficulty}
              onChange={setDifficulty}
              {...(difficulty === 'any' ? {} : { helperText: DIFFICULTY_HELP_TEXT })}
            />
          </Grid>
        </Grid>
      </Stack>
      <QueryStateBoundary
        query={suggestionsQuery}
        loadingLabel="Buscando juegos"
        errorMessage="No pudimos buscar los juegos. Revisa tu conexión y vuelve a intentarlo."
      >
        {(games) =>
          games.length === 0 ? (
            <EmptyState
              title="Ningún juego encaja"
              description="Prueba con menos condiciones o elige los juegos de un grupo."
            />
          ) : (
            <>
              <Button
                variant="contained"
                size="large"
                startIcon={<CasinoIcon />}
                onClick={chooseAtRandom}
                sx={{ width: { xs: '100%', md: 'auto' } }}
              >
                Elegir uno al azar
              </Button>
              <Stack aria-live="polite" sx={{ marginTop: 3 }}>
                {chosenGame ? (
                  <PageSection title="Hoy toca">
                    <GameCard game={chosenGame} extraDetails={formatGameOwners(chosenGame)} />
                  </PageSection>
                ) : null}
              </Stack>
              <Typography color="textSecondary" sx={{ marginBottom: 2 }}>
                {games.length === 1 ? 'Encaja 1 juego' : `Encajan ${String(games.length)} juegos`}
              </Typography>
              <ResponsiveGrid>
                {games.map((game) => (
                  <GameCard key={game.id} game={game} extraDetails={formatGameOwners(game)} />
                ))}
              </ResponsiveGrid>
            </>
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
