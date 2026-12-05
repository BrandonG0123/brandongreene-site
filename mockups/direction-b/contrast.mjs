// Checks every text/background pair Direction B uses against WCAG AA.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const L = (h) => { const [r, g, b] = hex(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ['chalk on court', '#F7F5EE', '#0E2A4A', 4.5], ['haze on court', '#A9BCD3', '#0E2A4A', 4.5],
  ['ball on court', '#D4FF3A', '#0E2A4A', 4.5], ['court on ball', '#0E2A4A', '#D4FF3A', 4.5],
  ['haze on card', '#A9BCD3', '#123457', 4.5], ['out-call on court', '#FF8A6B', '#0E2A4A', 4.5],
  ['ink on paper', '#121821', '#F3EFE4', 4.5], ['graphite on paper', '#4F5866', '#F3EFE4', 4.5],
  ['graphite on white', '#4F5866', '#FFFFFF', 4.5], ['clay on paper', '#B23A12', '#F3EFE4', 4.5],
  ['rule on paper (non-text)', '#8C8576', '#F3EFE4', 3], ['ink on live row', '#121821', '#E3F68F', 4.5],
  ['focus: court ring on paper', '#0E2A4A', '#F3EFE4', 3], ['focus: court ring on white', '#0E2A4A', '#FFFFFF', 3],
  ['focus: ball ring on court', '#D4FF3A', '#0E2A4A', 3], ['focus: court ring on ball', '#0E2A4A', '#D4FF3A', 3],
];
let bad = 0;
for (const [n, f, b, min] of pairs) {
  const r = ratio(f, b); if (r < min) bad++;
  console.log(`${r >= min ? 'ok  ' : 'FAIL'} ${r.toFixed(2)}:1  ${n}`);
}
process.exit(bad ? 1 : 0);
