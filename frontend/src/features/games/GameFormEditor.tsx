import Grid from '@mui/material/Grid';
import { useState } from 'react';

import { ApiError } from '../../api/httpClient';
import { Form } from '../../components/Form';
import { FormTextField } from '../../components/FormTextField';
import { NumberField, parseOptionalNumber } from '../../components/NumberField';
import { OptionToggle } from '../../components/OptionToggle';
import { useFormFields } from '../../hooks/useFormFields';
import { MATCH_MODE_LABELS } from './formatGameDetails';
import { GamePicker, type PickedGame } from './GamePicker';
import type { GameDetails, GameForm, MatchMode } from './gameTypes';

const PLAYERS_DIGITS = 3;
const MINUTES_DIGITS = 4;
const YEAR_DIGITS = 4;
const HALF_WIDTH_COLUMNS = 6;

const MATCH_MODES: readonly { value: MatchMode; label: string }[] = [
  { value: 'competitive', label: MATCH_MODE_LABELS.competitive },
  { value: 'cooperative', label: MATCH_MODE_LABELS.cooperative },
  { value: 'team_based', label: MATCH_MODE_LABELS.team_based },
];

interface GameFormEditorProps {
  /** A game to edit, or only the name of a new one. */
  initialGame: GameDetails | { name: string };
  submitLabel: string;
  isSubmitting: boolean;
  error: unknown;
  onSubmit: (form: GameForm) => void;
}

function writeNumber(value: number | null): string {
  return value === null ? '' : String(value);
}

export function GameFormEditor({
  initialGame,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
}: GameFormEditorProps) {
  const savedGame = 'id' in initialGame ? initialGame : null;
  const { values, getFieldProps } = useFormFields(
    {
      name: initialGame.name,
      minimum_players: writeNumber(savedGame?.minimum_players ?? null),
      maximum_players: writeNumber(savedGame?.maximum_players ?? null),
      minimum_playing_minutes: writeNumber(savedGame?.minimum_playing_minutes ?? null),
      maximum_playing_minutes: writeNumber(savedGame?.maximum_playing_minutes ?? null),
      year_published: writeNumber(savedGame?.year_published ?? null),
    },
    error,
  );
  const [matchMode, setMatchMode] = useState<MatchMode>(
    savedGame?.default_match_mode ?? 'competitive',
  );
  const [baseGame, setBaseGame] = useState<PickedGame | null>(savedGame?.base_games[0] ?? null);
  const baseGameError = error instanceof ApiError ? error.fieldErrors.base_game_id : undefined;

  return (
    <Form
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      error={error}
      onSubmit={() => {
        onSubmit({
          name: values.name,
          minimum_players: parseOptionalNumber(values.minimum_players),
          maximum_players: parseOptionalNumber(values.maximum_players),
          minimum_playing_minutes: parseOptionalNumber(values.minimum_playing_minutes),
          maximum_playing_minutes: parseOptionalNumber(values.maximum_playing_minutes),
          year_published: parseOptionalNumber(values.year_published),
          default_match_mode: matchMode,
          base_game_id: baseGame?.id ?? null,
        });
      }}
    >
      <FormTextField
        {...getFieldProps('name')}
        label="Nombre del juego"
        helperText="Es lo único obligatorio."
      />
      <OptionToggle
        label="Cómo se juega"
        options={MATCH_MODES}
        value={matchMode}
        onChange={setMatchMode}
      />
      <Grid container spacing={2}>
        <Grid size={HALF_WIDTH_COLUMNS}>
          <NumberField
            {...getFieldProps('minimum_players')}
            label="Jugadores, mínimo"
            maximumDigits={PLAYERS_DIGITS}
          />
        </Grid>
        <Grid size={HALF_WIDTH_COLUMNS}>
          <NumberField
            {...getFieldProps('maximum_players')}
            label="Jugadores, máximo"
            maximumDigits={PLAYERS_DIGITS}
          />
        </Grid>
        <Grid size={HALF_WIDTH_COLUMNS}>
          <NumberField
            {...getFieldProps('minimum_playing_minutes')}
            label="Minutos, mínimo"
            maximumDigits={MINUTES_DIGITS}
          />
        </Grid>
        <Grid size={HALF_WIDTH_COLUMNS}>
          <NumberField
            {...getFieldProps('maximum_playing_minutes')}
            label="Minutos, máximo"
            maximumDigits={MINUTES_DIGITS}
          />
        </Grid>
      </Grid>
      <NumberField {...getFieldProps('year_published')} label="Año" maximumDigits={YEAR_DIGITS} />
      <GamePicker
        label="Juego base"
        value={baseGame}
        onChange={setBaseGame}
        helperText="Solo si es una expansión."
        errorMessage={baseGameError}
        {...(savedGame ? { excludedGameId: savedGame.id } : {})}
      />
    </Form>
  );
}
