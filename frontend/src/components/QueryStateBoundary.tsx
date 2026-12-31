import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import type { ReactNode } from 'react';

/** What this needs from any query, whether it loads one answer or several pages. */
interface LoadableQuery<Data> {
  data: Data | undefined;
  isError: boolean;
  refetch: () => Promise<unknown>;
}

interface QueryStateBoundaryProps<Data> {
  query: LoadableQuery<Data>;
  loadingLabel: string;
  errorMessage: string;
  children: (data: Data) => ReactNode;
}

/** Shows loading and error states the same way everywhere. Data already loaded stays visible. */
export function QueryStateBoundary<Data>({
  query,
  loadingLabel,
  errorMessage,
  children,
}: QueryStateBoundaryProps<Data>) {
  if (query.data !== undefined) {
    return children(query.data);
  }
  if (query.isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            onClick={() => {
              void query.refetch();
            }}
          >
            Reintentar
          </Button>
        }
      >
        {errorMessage}
      </Alert>
    );
  }
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', paddingY: 6 }}>
      <CircularProgress color="secondary" aria-label={loadingLabel} />
    </Box>
  );
}
