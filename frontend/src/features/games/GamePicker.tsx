import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import { useState } from 'react';

import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { GameList, GameSummary } from './gameTypes';
import { useGames } from './useGames';

export type PickedGame = Pick<GameSummary, 'id' | 'name'>;

interface GamePickerProps<Game extends PickedGame> {
  label: string;
  value: Game | null;
  onChange: (game: GameSummary | null) => void;
  gameList?: GameList;
  /** Only games that can be played in this group, or in any of theirs when it is null. */
  playableInGroupId?: number | null;
  /** A game that makes no sense here, such as the one being edited. */
  excludedGameId?: number;
  helperText?: string | undefined;
  errorMessage?: string | undefined;
}

/** Finds a game by its name. The API does the search, so accents and typing errors are fine. */
export function GamePicker<Game extends PickedGame>({
  label,
  value,
  onChange,
  gameList,
  playableInGroupId,
  excludedGameId,
  helperText,
  errorMessage,
}: GamePickerProps<Game>) {
  const [searchText, setSearchText] = useState('');
  const settledText = useDebouncedValue(searchText.trim());
  // Once a game is chosen its name fills the field, and that is not a new search.
  const search = settledText === value?.name ? '' : settledText;
  const { data: games = [], isFetching } = useGames({ search, gameList, playableInGroupId });

  return (
    <Autocomplete<PickedGame>
      fullWidth
      value={value}
      options={games.filter(({ id }) => id !== excludedGameId)}
      getOptionLabel={({ name }) => name}
      getOptionKey={({ id }) => id}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      filterOptions={(options) => options}
      loading={isFetching}
      loadingText="Buscando…"
      noOptionsText="No encontramos ese juego"
      openText="Ver juegos"
      closeText="Cerrar"
      clearText="Quitar juego"
      onInputChange={(_event, text) => {
        setSearchText(text);
      }}
      onChange={(_event, game) => {
        onChange(games.find(({ id }) => id === game?.id) ?? null);
      }}
      renderInput={(inputProps) => (
        <TextField
          {...inputProps}
          label={label}
          error={errorMessage !== undefined}
          helperText={errorMessage ?? helperText}
        />
      )}
    />
  );
}
