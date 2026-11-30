export function generateOrderCode(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[Math.floor(Math.random() * letters.length)];
  const digits = Math.floor(Math.random() * 100)
    .toString()
    .padStart(2, '0');
  return `${letter}${digits}`;
}
