import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { applyInitialColorScheme } from './theme/initialColorScheme';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('The page has no #root element');
}

applyInitialColorScheme();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
