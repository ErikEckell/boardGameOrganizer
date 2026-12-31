import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { ApiError, getErrorMessage } from '../../api/httpClient';
import { ChipSelector } from '../../components/ChipSelector';
import { Form } from '../../components/Form';
import { FormTextField } from '../../components/FormTextField';
import { NumberField, parseOptionalNumber } from '../../components/NumberField';
import { OptionToggle } from '../../components/OptionToggle';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { SelectField } from '../../components/SelectField';
import { useFormFields } from '../../hooks/useFormFields';
import { MATCH_MODE_OPTIONS } from '../games/formatGameDetails';
import { GamePicker, type PickedGame } from '../games/GamePicker';
import type { MatchMode } from '../games/gameTypes';
import { useGame } from '../games/useGames';
import { useGroups } from '../groups/useGroups';
import { formatIsoDate } from './formatMatch';
import { MatchResultFields } from './MatchResultFields';
import { buildSides, INITIAL_RESULTS, readResults } from './matchResults';
import type { MatchForm, MatchSummary } from './matchTypes';
import { type PickedPlayer, PlayerPicker } from './PlayerPicker';
import { useAvailablePlayers } from './useMatches';

const NO_GROUP = 'none';
const MINUTES_DIGITS = 4;
const MAXIMUM_NOTES_LENGTH = 2000;
const NOTES_ROWS = 3;

const STEPS = [
  { name: 'game', label: 'Juego' },
  { name: 'players', label: 'Personas' },
  { name: 'result', label: 'Resultado' },
] as const;
const LAST_STEP = STEPS.length - 1;
const FIRST_STEP_FIELDS = ['game_id', 'group_id', 'played_on'];

export interface PlayedGame extends PickedGame {
  default_match_mode: MatchMode;
}

interface MatchEditorProps {
  savedMatch?: MatchSummary;
  initialGame?: PlayedGame | null;
  initialGroupId?: number | null;
  isSubmitting: boolean;
  error: unknown;
  onSubmit: (form: MatchForm) => void;
}

function readFieldErrors(error: unknown): [field: string, message: string][] {
  return error instanceof ApiError ? Object.entries(error.fieldErrors) : [];
}

function readSavedPlayers(match: MatchSummary): PickedPlayer[] {
  return match.sides.flatMap(({ players }) =>
    players.map(({ player_id, name }) => ({ player_id, name, is_current_user: false })),
  );
}

function ExpansionPicker({
  gameId,
  selectedIds,
  onChange,
}: {
  gameId: number;
  selectedIds: readonly number[];
  onChange: (expansionIds: number[]) => void;
}) {
  const { data: game } = useGame(gameId);

  if (!game || game.expansions.length === 0) {
    return null;
  }
  return (
    <Stack spacing={1}>
      <Typography component="h2" variant="subtitle1">
        ¿Usaron expansiones?
      </Typography>
      <ChipSelector
        label="Expansiones"
        options={game.expansions.map(({ id, name }) => ({ value: id, label: name }))}
        selectedValues={selectedIds}
        onToggle={(expansionId) => {
          onChange(
            selectedIds.includes(expansionId)
              ? selectedIds.filter((id) => id !== expansionId)
              : [...selectedIds, expansionId],
          );
        }}
      />
    </Stack>
  );
}

/** Three short steps with everything usual already filled in: today, the mode and yourself. */
export function MatchEditor({
  savedMatch,
  initialGame = null,
  initialGroupId = null,
  isSubmitting,
  error,
  onSubmit,
}: MatchEditorProps) {
  const [stepPosition, setStepPosition] = useState(0);
  const [missingAnswer, setMissingAnswer] = useState<string | null>(null);
  const [handledError, setHandledError] = useState<unknown>(null);
  const [game, setGame] = useState<PickedGame | null>(savedMatch?.game ?? initialGame);
  const [groupId, setGroupId] = useState(savedMatch?.group?.id ?? initialGroupId);
  const [mode, setMode] = useState<MatchMode>(
    savedMatch?.mode ?? initialGame?.default_match_mode ?? 'competitive',
  );
  const [chosenPlayers, setChosenPlayers] = useState<PickedPlayer[] | null>(
    savedMatch ? readSavedPlayers(savedMatch) : null,
  );
  const [results, setResults] = useState(savedMatch ? readResults(savedMatch) : INITIAL_RESULTS);
  const [expansionIds, setExpansionIds] = useState(
    savedMatch?.expansions.map(({ id }) => id) ?? [],
  );
  const { values, getFieldProps } = useFormFields(
    {
      played_on: savedMatch?.played_on ?? formatIsoDate(new Date()),
      duration_minutes: String(savedMatch?.duration_minutes ?? ''),
      notes: savedMatch?.notes ?? '',
    },
    error,
  );
  const { data: groups = [] } = useGroups();
  const playersQuery = useAvailablePlayers(groupId);
  // Until someone is chosen, the person who records the match is the only one.
  const players =
    chosenPlayers ?? playersQuery.data?.filter(({ is_current_user }) => is_current_user) ?? [];
  const fieldErrors = readFieldErrors(error);

  // The answer that must be corrected can be in a step that is no longer on screen.
  if (error !== handledError) {
    setHandledError(error);
    if (fieldErrors.some(([field]) => FIRST_STEP_FIELDS.includes(field))) {
      setStepPosition(0);
    }
  }

  const step = STEPS[stepPosition]?.name;
  const resultErrors = fieldErrors.filter(
    ([field]) => field.startsWith('sides') || field.startsWith('expansion'),
  );

  function findMissingAnswer(): string | null {
    if (step === 'game') {
      if (game === null) {
        return 'Elige a qué jugaron.';
      }
      return values.played_on === '' ? 'Elige qué día jugaron.' : null;
    }
    return players.length === 0 ? 'Elige al menos a una persona.' : null;
  }

  function goToStep(position: number) {
    setMissingAnswer(null);
    setStepPosition(position);
    window.scrollTo({ top: 0 });
  }

  function continueOrSave() {
    const missing = findMissingAnswer();
    if (missing !== null || game === null) {
      setMissingAnswer(missing);
      return;
    }
    if (stepPosition < LAST_STEP) {
      goToStep(stepPosition + 1);
      return;
    }
    onSubmit({
      game_id: game.id,
      group_id: groupId,
      played_on: values.played_on,
      duration_minutes: parseOptionalNumber(values.duration_minutes),
      notes: values.notes,
      mode,
      sides: buildSides(
        mode,
        players.map(({ player_id }) => player_id),
        results,
      ),
      expansion_game_ids: expansionIds,
    });
  }

  return (
    <Stack spacing={3}>
      <Stepper activeStep={stepPosition} alternativeLabel>
        {STEPS.map(({ name, label }) => (
          <Step key={name}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <Form
        submitLabel={stepPosition === LAST_STEP ? 'Guardar partida' : 'Siguiente'}
        isSubmitting={isSubmitting}
        error={error}
        onSubmit={continueOrSave}
        footer={
          stepPosition > 0 ? (
            <Button
              color="secondary"
              onClick={() => {
                goToStep(stepPosition - 1);
              }}
            >
              Atrás
            </Button>
          ) : null
        }
      >
        {missingAnswer === null ? null : <Alert severity="error">{missingAnswer}</Alert>}
        {step === 'game' ? (
          <>
            {groups.length > 0 ? (
              <SelectField
                label="¿Con quién la compartes?"
                options={[
                  { value: NO_GROUP, label: 'Solo con quienes jugaron' },
                  ...groups.map(({ id, name }) => ({ value: String(id), label: name })),
                ]}
                value={groupId === null ? NO_GROUP : String(groupId)}
                onChange={(selectedGroup) => {
                  setGroupId(selectedGroup === NO_GROUP ? null : Number(selectedGroup));
                }}
              />
            ) : null}
            <GamePicker
              label="¿A qué jugaron?"
              value={game}
              playableInGroupId={groupId}
              helperText="Puede ser un juego tuyo o de tus grupos."
              errorMessage={fieldErrors.find(([field]) => field === 'game_id')?.[1]}
              onChange={(selectedGame) => {
                setGame(selectedGame);
                setExpansionIds([]);
                if (selectedGame) {
                  setMode(selectedGame.default_match_mode);
                }
              }}
            />
            <FormTextField
              {...getFieldProps('played_on')}
              label="¿Qué día?"
              type="date"
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { max: formatIsoDate(new Date()) },
              }}
            />
          </>
        ) : null}
        {step === 'players' ? (
          <QueryStateBoundary
            query={playersQuery}
            loadingLabel="Cargando las personas"
            errorMessage={getErrorMessage(playersQuery.error)}
          >
            {(availablePlayers) => (
              <>
                <Typography component="h2" variant="h6">
                  ¿Quiénes jugaron?
                </Typography>
                <PlayerPicker
                  availablePlayers={availablePlayers}
                  selectedPlayers={players}
                  onChange={(changedPlayers) => {
                    setMissingAnswer(null);
                    setChosenPlayers(changedPlayers);
                  }}
                />
              </>
            )}
          </QueryStateBoundary>
        ) : null}
        {step === 'result' ? (
          <>
            {resultErrors.map(([field, message]) => (
              <Alert key={field} severity="error">
                {message}
              </Alert>
            ))}
            <OptionToggle
              label="Cómo se jugó"
              options={MATCH_MODE_OPTIONS}
              value={mode}
              onChange={setMode}
            />
            <MatchResultFields
              mode={mode}
              players={players}
              results={results}
              onChange={setResults}
            />
            {game ? (
              <ExpansionPicker
                gameId={game.id}
                selectedIds={expansionIds}
                onChange={setExpansionIds}
              />
            ) : null}
            <NumberField
              {...getFieldProps('duration_minutes')}
              label="Duración en minutos"
              helperText="Opcional."
              maximumDigits={MINUTES_DIGITS}
            />
            <FormTextField
              {...getFieldProps('notes')}
              label="Notas"
              helperText="Opcional."
              multiline
              minRows={NOTES_ROWS}
              slotProps={{ htmlInput: { maxLength: MAXIMUM_NOTES_LENGTH } }}
            />
          </>
        ) : null}
      </Form>
    </Stack>
  );
}
