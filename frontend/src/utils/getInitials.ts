const WORDS = /[\p{L}\p{N}]+/gu;
const UNKNOWN_INITIALS = '?';

/** "Sky Team" is ST, and "Azul" is Az. */
export function getInitials(name: string): string {
  const [firstWord, secondWord] = name.normalize().match(WORDS) ?? [];
  if (firstWord === undefined) {
    return UNKNOWN_INITIALS;
  }
  const [firstLetter = '', nextLetter = ''] = Array.from(firstWord);
  const [secondWordLetter = ''] = Array.from(secondWord ?? '');
  return (
    firstLetter.toLocaleUpperCase('es') + (secondWordLetter.toLocaleUpperCase('es') || nextLetter)
  );
}
