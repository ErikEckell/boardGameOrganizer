import { type ComponentType, lazy } from 'react';

/** Pages are named exports, and React only knows how to load default ones. */
export function lazyPage<Name extends string>(
  loadModule: () => Promise<Record<Name, ComponentType>>,
  name: Name,
) {
  return lazy(async () => ({ default: (await loadModule())[name] }));
}
