import { type RefObject, useEffect } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/** Key that the router gives to the page where the app was opened. */
export const FIRST_PAGE_KEY = 'default';

/**
 * The browser does this when it opens a page, but not when the app changes it by itself:
 * it starts at the top, and screen readers say the title. Going back keeps the scroll position.
 */
export function usePageArrival(titleRef: RefObject<HTMLElement | null>) {
  const { pathname, key } = useLocation();
  const navigationType = useNavigationType();
  const isFirstPage = key === FIRST_PAGE_KEY;
  const isGoingBack = navigationType === NavigationType.Pop;

  useEffect(() => {
    if (isFirstPage) {
      return;
    }
    if (!isGoingBack) {
      window.scrollTo(0, 0);
    }
    titleRef.current?.focus({ preventScroll: true });
    // Filters also change the address, but the person is still on the same page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}
