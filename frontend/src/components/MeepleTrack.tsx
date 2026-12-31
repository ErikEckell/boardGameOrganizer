import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

import { MeepleIcon } from './MeepleIcon';

const hop = keyframes`
  0%, 100% { transform: translate(-50%, 0) }
  45% { transform: translate(-50%, -45%) }
`;

/** The last space is wider, because the group is waiting there. */
const GOAL_WIDTH = 3;
const PLAYER_PLACE_IN_GOAL = 0.5;
const GROUP_PLACES_IN_GOAL = [1.5, 2.5] as const;

interface MeepleTrackProps {
  /** Spaces before the goal. */
  stepCount: number;
  completedStepCount: number;
}

/** A piece of a board where the player moves one space for each thing they complete. */
export function MeepleTrack({ stepCount, completedStepCount }: MeepleTrackProps) {
  const trackWidth = stepCount + GOAL_WIDTH;
  const isInGoal = completedStepCount >= stepCount;
  const playerPlace = isInGoal ? stepCount + PLAYER_PLACE_IN_GOAL : completedStepCount + 0.5;
  const getPosition = (place: number) => `${String((place / trackWidth) * 100)}%`;

  return (
    <Box aria-hidden sx={{ position: 'relative', paddingTop: { xs: 5, md: 11 } }}>
      <Box sx={{ display: 'flex', gap: { xs: 0.75, md: 1.25 } }}>
        {Array.from({ length: stepCount + 1 }, (_space, position) => (
          <Box
            key={position}
            sx={{
              flex: position === stepCount ? GOAL_WIDTH : 1,
              height: { xs: 20, md: 44 },
              borderRadius: 1,
              border: 2,
              borderColor: 'text.primary',
              backgroundColor:
                position < completedStepCount ? 'text.primary' : 'background.default',
              transition: 'background-color 250ms',
            }}
          />
        ))}
      </Box>
      {GROUP_PLACES_IN_GOAL.map((place) => (
        <MeepleIcon
          key={place}
          sx={{
            position: 'absolute',
            left: getPosition(stepCount + place),
            bottom: { xs: 10, md: 24 },
            transform: 'translateX(-50%)',
            fontSize: { xs: 40, md: 76 },
            color: 'secondary.main',
          }}
        />
      ))}
      <MeepleIcon
        // Another key starts the hop again on each space.
        key={playerPlace}
        sx={{
          position: 'absolute',
          left: getPosition(playerPlace),
          bottom: { xs: 10, md: 24 },
          transform: 'translateX(-50%)',
          fontSize: { xs: 40, md: 76 },
          color: 'text.primary',
          '@media (prefers-reduced-motion: no-preference)': {
            animation: `${hop} 320ms ease-out`,
          },
        }}
      />
    </Box>
  );
}
