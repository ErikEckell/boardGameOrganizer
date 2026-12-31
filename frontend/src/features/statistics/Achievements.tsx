import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import Avatar from '@mui/material/Avatar';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../../api/httpClient';
import { PageSection } from '../../components/PageSection';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import type { AchievementProgress } from './statisticsTypes';
import { useAchievements } from './useStatistics';

const WHOLE_PERCENTAGE = 100;

function AchievementCard({ achievement }: { achievement: AchievementProgress }) {
  const { name, description, progress, goal, is_unlocked: isUnlocked } = achievement;
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent component={Stack} spacing={1}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar
            sx={{
              ...(isUnlocked
                ? { backgroundColor: 'primary.main', color: 'primary.contrastText' }
                : { backgroundColor: 'action.hover', color: 'text.disabled' }),
            }}
          >
            <EmojiEventsIcon />
          </Avatar>
          <Typography component="h3" variant="h6">
            {name}
          </Typography>
        </Stack>
        <Typography variant="body2">{description}</Typography>
        <LinearProgress
          variant="determinate"
          color="secondary"
          value={(WHOLE_PERCENTAGE * progress) / goal}
          aria-label={`Avance de ${name}`}
        />
        <Typography variant="body2" color="textSecondary">
          {isUnlocked ? 'Conseguido' : `${String(progress)} de ${String(goal)}`}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function Achievements() {
  const achievementsQuery = useAchievements();

  return (
    <PageSection title="Logros">
      <QueryStateBoundary
        query={achievementsQuery}
        loadingLabel="Cargando los logros"
        errorMessage={getErrorMessage(achievementsQuery.error)}
      >
        {(achievements) => (
          <ResponsiveGrid>
            {achievements.map((achievement) => (
              <AchievementCard key={achievement.code} achievement={achievement} />
            ))}
          </ResponsiveGrid>
        )}
      </QueryStateBoundary>
    </PageSection>
  );
}
