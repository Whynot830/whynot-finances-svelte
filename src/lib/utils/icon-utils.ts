/** Convert kebab-case to PascalCase (e.g. "a-arrow-down" -> "AArrowDown") */
export function kebabToPascal(str: string): string {
  return str
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('');
}
