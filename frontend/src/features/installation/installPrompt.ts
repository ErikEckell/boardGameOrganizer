import { useSyncExternalStore } from 'react';

/** Chrome, Edge and Samsung Internet send it. TypeScript does not know it because Safari does not. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

const INSTALL_PROMPT_EVENT = 'beforeinstallprompt';
const APP_INSTALLED_EVENT = 'appinstalled';

let savedPrompt: InstallPromptEvent | null = null;
const subscribers = new Set<() => void>();

function savePrompt(prompt: InstallPromptEvent | null) {
  savedPrompt = prompt;
  subscribers.forEach((notify) => {
    notify();
  });
}

function subscribe(notify: () => void) {
  subscribers.add(notify);
  return () => {
    subscribers.delete(notify);
  };
}

/** The browser offers it once, right after loading, so it is kept until someone wants it. */
export function listenForInstallPrompt() {
  window.addEventListener(INSTALL_PROMPT_EVENT, (event) => {
    event.preventDefault();
    savePrompt(event as InstallPromptEvent);
  });
  window.addEventListener(APP_INSTALLED_EVENT, () => {
    savePrompt(null);
  });
}

export function useCanInstall(): boolean {
  return useSyncExternalStore(subscribe, () => savedPrompt !== null);
}

/** Each offer of the browser works only once. */
export async function askToInstall() {
  const prompt = savedPrompt;
  savePrompt(null);
  await prompt?.prompt();
}
