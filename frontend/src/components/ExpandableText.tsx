import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

/** Four lines of text. */
const COLLAPSED_HEIGHT = '6em';
/** Shorter texts fit in those lines even on a small phone. */
const SHORT_TEXT_LENGTH = 120;

interface ExpandableTextProps {
  children: string;
  /** Language of the text, when it is not the one of the app. */
  language?: string;
}

/** Shows the start of a long text, and the rest when someone asks for it. */
export function ExpandableText({ children, language }: ExpandableTextProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong = children.length > SHORT_TEXT_LENGTH || children.includes('\n');

  return (
    <Stack sx={{ alignItems: 'start' }}>
      <Typography
        lang={language}
        sx={{
          whiteSpace: 'pre-line',
          overflowWrap: 'anywhere',
          ...(isLong && !isExpanded
            ? {
                maxHeight: COLLAPSED_HEIGHT,
                overflow: 'hidden',
              }
            : {}),
        }}
      >
        {children}
      </Typography>
      {isLong ? (
        <Button
          color="secondary"
          aria-expanded={isExpanded}
          onClick={() => {
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded ? 'Leer menos' : 'Leer más'}
        </Button>
      ) : null}
    </Stack>
  );
}
