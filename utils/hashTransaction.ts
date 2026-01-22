export function hashTransaction(
  date: string,
  amount: number,
  description: string
): string {
  const str = `${date}-${amount}-${description}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}