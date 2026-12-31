import { useParams } from 'react-router';

const WHOLE_NUMBER = /^\d+$/;
/** The API answers that it does not exist, so the page explains it as any other missing item. */
const NONEXISTENT_ID = 0;

export function parseId(text: string): number {
  const id = WHOLE_NUMBER.test(text) ? Number(text) : NONEXISTENT_ID;
  return Number.isSafeInteger(id) ? id : NONEXISTENT_ID;
}

export function useNumericParameter(name: string): number {
  return parseId(useParams()[name] ?? '');
}
