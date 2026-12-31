// Keyboard layout, shared by the keyboard itself and the letters that land on it.
const ROWS = [
  ['`', ...'1234567890-=', ['', 1.6]], [['', 1.5], ...'QWERTYUIOP[]', ['', 1.1]],
  [['', 1.8], ...'ASDFGHJKL;\'', ['', 1.86]], [['', 2.35], ...'ZXCVBNM,./', ['', 2.4]],
  [['', 1.2], ['', 1.2], ['', 1.2], [' ', 5.6], ['', 1.2], ['', 1.2], ['', 1.2], ['', 1.2]],
]
const U = 0.19
export const KEYS = []
ROWS.forEach((row, r) => {
  const ks = row.map((k) => (Array.isArray(k) ? k : [k, 1])), total = ks.reduce((n, k) => n + k[1] * U + 0.013, 0)
  let x = -total / 2
  for (const [l, w] of ks) { KEYS.push({ l, w: w * U, x: x + (w * U) / 2, z: -0.72 + r * 0.205, y: 0 }); x += w * U + 0.013 }
})
export const keyAt = Object.fromEntries(KEYS.map((k) => [k.l, k]))
export const DECK = [2.96, 1.1] // the dark panel around the keys, width and depth
export const KW = 2.9, KH = 1.12, KZ = -0.31
