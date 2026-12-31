import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

/** Elements appear in milliseconds, but a busy computer can take much longer. */
const ELEMENT_WAIT_MILLISECONDS = 4000;

configure({ reactStrictMode: true, asyncUtilTimeout: ELEMENT_WAIT_MILLISECONDS });

afterEach(() => {
  cleanup();
});
