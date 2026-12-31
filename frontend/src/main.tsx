import '@fontsource-variable/gabarito/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { listenForInstallPrompt } from './features/installation/installPrompt';
import { applyInitialColorScheme } from './theme/initialColorScheme';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('The page has no #root element');
}

applyInitialColorScheme();
listenForInstallPrompt();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
