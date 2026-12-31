import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/** Elements appear in milliseconds, but the first page of a file loads on a busy computer. */
const ELEMENT_WAIT_MILLISECONDS = 10_000;

configure({ reactStrictMode: true, asyncUtilTimeout: ELEMENT_WAIT_MILLISECONDS });

// jsdom has no layout, so it cannot scroll.
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

afterEach(() => {
  cleanup();
});
