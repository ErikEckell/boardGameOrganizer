import Button from '@mui/material/Button';

interface LoadMoreButtonProps {
  label: string;
  query: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
  };
}

/** Appears only when a long list has more pages. */
export function LoadMoreButton({ label, query }: LoadMoreButtonProps) {
  if (!query.hasNextPage) {
    return null;
  }
  return (
    <Button
      fullWidth
      variant="outlined"
      color="secondary"
      loading={query.isFetchingNextPage}
      onClick={() => {
        void query.fetchNextPage();
      }}
      sx={{ marginTop: 3 }}
    >
      {label}
    </Button>
  );
}
