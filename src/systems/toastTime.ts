/** How long a toast stays: `perLineMs` for each line of text, so a three-line notice is not gone before it is read. */
export function toastDuration(text: string, perLineMs: number): number {
  const lines = text.split('\n').filter((l) => l.length > 0).length;
  return perLineMs * Math.max(1, lines);
}
