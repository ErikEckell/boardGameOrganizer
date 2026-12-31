import Container from '@mui/material/Container';
import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
}

export function PageContainer({ children }: PageContainerProps) {
  return (
    <Container component="main" maxWidth="md" sx={{ paddingY: { xs: 3, sm: 5 } }}>
      {children}
    </Container>
  );
}
