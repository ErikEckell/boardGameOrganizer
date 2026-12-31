import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRef, type ReactNode } from 'react';

/** Leaves the results below the header, which stays on screen. */
const HEADER_SPACE = 10;

interface PagedContentProps {
  /** Says what the pages are of, because a screen can have two lists. */
  label: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  children: ReactNode;
}

/** One page of a list, with buttons to change it. They only appear when there are more. */
export function PagedContent({
  label,
  page,
  pageCount,
  onPageChange,
  children,
}: PagedContentProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  function openPage(newPage: number) {
    onPageChange(newPage);
    contentRef.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <Stack
      ref={contentRef}
      spacing={2}
      sx={{ scrollMarginTop: (theme) => theme.spacing(HEADER_SPACE) }}
    >
      <Box>{children}</Box>
      {pageCount > 1 ? (
        <Stack
          component="nav"
          aria-label={label}
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'center' }}
        >
          <Button
            color="secondary"
            disabled={page <= 1}
            onClick={() => {
              openPage(page - 1);
            }}
          >
            Anterior
          </Button>
          <Typography variant="body2" aria-live="polite">
            Página {page} de {pageCount}
          </Typography>
          <Button
            color="secondary"
            disabled={page >= pageCount}
            onClick={() => {
              openPage(page + 1);
            }}
          >
            Siguiente
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
