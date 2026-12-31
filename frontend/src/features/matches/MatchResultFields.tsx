import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

import { OptionToggle } from '../../components/OptionToggle';
import { ScoreField } from '../../components/ScoreField';
import { SelectField } from '../../components/SelectField';
import type { MatchMode } from '../games/gameTypes';
import {
  EMPTY_TEAM,
  getTeamLabel,
  getTeamPosition,
  type MatchResults,
  NO_RESULT,
  type SideResult,
  type TeamResult,
} from './matchResults';
import type { PickedPlayer } from './PlayerPicker';

const HALF_WIDTH_COLUMNS = 6;
const MAXIMUM_TEAM_NAME_LENGTH = 40;

const SHARED_RESULTS = [
  { value: 'won', label: 'Ganaron' },
  { value: 'lost', label: 'Perdieron' },
] as const;

interface SideResultCardProps {
  sideName: string;
  result: SideResult;
  onChange: (result: SideResult) => void;
  children?: ReactNode;
}

/** The same card for a player and for a team. */
function SideResultCard({ sideName, result, onChange, children }: SideResultCardProps) {
  return (
    <Card variant="outlined">
      <CardContent component={Stack} spacing={2}>
        {children ?? (
          <Typography component="h3" variant="subtitle1" sx={{ overflowWrap: 'anywhere' }}>
            {sideName}
          </Typography>
        )}
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={HALF_WIDTH_COLUMNS}>
            <Button
              fullWidth
              size="large"
              variant={result.isWinner ? 'contained' : 'outlined'}
              color={result.isWinner ? 'primary' : 'secondary'}
              startIcon={<EmojiEventsIcon />}
              aria-label={`Ganó ${sideName}`}
              aria-pressed={result.isWinner}
              onClick={() => {
                onChange({ ...result, isWinner: !result.isWinner });
              }}
            >
              Ganó
            </Button>
          </Grid>
          <Grid size={HALF_WIDTH_COLUMNS}>
            <ScoreField
              name={`score-${sideName}`}
              label="Puntaje"
              value={result.scoreText}
              errorMessage={undefined}
              onValueChange={(scoreText) => {
                onChange({ ...result, scoreText });
              }}
              slotProps={{
                htmlInput: { inputMode: 'decimal', 'aria-label': `Puntaje de ${sideName}` },
              }}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}

interface MatchResultFieldsProps {
  mode: MatchMode;
  players: readonly PickedPlayer[];
  results: MatchResults;
  onChange: (results: MatchResults) => void;
}

function TeamFields({ players, results, onChange }: Omit<MatchResultFieldsProps, 'mode'>) {
  const teamOptions = results.teams.map((team, position) => ({
    value: String(position),
    label: getTeamLabel(team, position),
  }));

  function changeTeam(changedPosition: number, changes: Partial<TeamResult>) {
    onChange({
      ...results,
      teams: results.teams.map((team, position) =>
        position === changedPosition ? { ...team, ...changes } : team,
      ),
    });
  }

  return (
    <>
      {players.map(({ player_id, name }) => (
        <SelectField
          key={player_id}
          label={`Equipo de ${name}`}
          options={teamOptions}
          value={String(getTeamPosition(results, player_id))}
          onChange={(position) => {
            onChange({
              ...results,
              teamByPlayer: { ...results.teamByPlayer, [player_id]: Number(position) },
            });
          }}
        />
      ))}
      {results.teams.map((team, position) => (
        <SideResultCard
          key={position}
          sideName={getTeamLabel(team, position)}
          result={team}
          onChange={(result) => {
            changeTeam(position, result);
          }}
        >
          <TextField
            fullWidth
            label={`Nombre del equipo ${String(position + 1)}`}
            value={team.name}
            onChange={(event) => {
              changeTeam(position, { name: event.target.value });
            }}
            slotProps={{ htmlInput: { maxLength: MAXIMUM_TEAM_NAME_LENGTH } }}
          />
        </SideResultCard>
      ))}
      {results.teams.length < players.length ? (
        <Button
          color="secondary"
          onClick={() => {
            onChange({ ...results, teams: [...results.teams, EMPTY_TEAM] });
          }}
        >
          Añadir otro equipo
        </Button>
      ) : null}
    </>
  );
}

/** Asks who won in the way that fits each mode. */
export function MatchResultFields({ mode, players, results, onChange }: MatchResultFieldsProps) {
  if (mode === 'team_based') {
    return <TeamFields players={players} results={results} onChange={onChange} />;
  }
  if (mode === 'cooperative') {
    return (
      <>
        <OptionToggle
          label="Resultado"
          options={SHARED_RESULTS}
          value={results.everyone.isWinner ? 'won' : 'lost'}
          onChange={(result) => {
            onChange({ ...results, everyone: { ...results.everyone, isWinner: result === 'won' } });
          }}
        />
        <ScoreField
          name="shared-score"
          label="Puntaje"
          helperText="Opcional."
          value={results.everyone.scoreText}
          errorMessage={undefined}
          onValueChange={(scoreText) => {
            onChange({ ...results, everyone: { ...results.everyone, scoreText } });
          }}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
        />
      </>
    );
  }
  return players.map(({ player_id, name }) => (
    <SideResultCard
      key={player_id}
      sideName={name}
      result={results.byPlayer[player_id] ?? NO_RESULT}
      onChange={(result) => {
        onChange({ ...results, byPlayer: { ...results.byPlayer, [player_id]: result } });
      }}
    />
  ));
}
