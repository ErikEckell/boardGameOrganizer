import { useState } from 'react';

export const FIRST_PAGE = 1;

/** Page of a list that is on screen. Another search starts again at the first one. */
export function usePageNumber(search: string): [number, (page: number) => void] {
  const [page, setPage] = useState(FIRST_PAGE);
  const [pagedSearch, setPagedSearch] = useState(search);
  if (pagedSearch !== search) {
    setPagedSearch(search);
    setPage(FIRST_PAGE);
  }
  return [pagedSearch === search ? page : FIRST_PAGE, setPage];
}
