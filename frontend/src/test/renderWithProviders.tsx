import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';

import { createQueryClient } from '../api/queryClient';

/** Each test gets its own cache, and failed requests are not retried behind its back. */
export function renderWithProviders(content: ReactNode, initialPath = '/') {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>{content}</MemoryRouter>
    </QueryClientProvider>,
  );
}
