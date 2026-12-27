// Bentuk Middle Island (murni matematika, dipakai mesin render, uji pijakan, DAN uji tembus).
// Danau oval di tengah (0,0). Samudra di utara (-z), dipisahkan jalur pasir tipis. Hutan di selatan (+z).
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let k = 0; k < o; k++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const DN = { rx: 80, rz: 36 }, BUKIT = { x: -118, z: 112, r: 58, h: 41 };
/** jarak kira-kira (meter) dari tepi danau: negatif di dalam air */
export const tepi = (x, z) => { const e = Math.hypot(x / DN.rx, z / DN.rz) || 1e-6, g = Math.hypot(x / DN.rx / DN.rx, z / DN.rz / DN.rz) / e; return (e - 1) / Math.max(g, .004) + .5 * (vn(x * .13 + 40, z * .13 + 9) - .5); };
/** jarak kira-kira (meter) dari garis pantai: positif di darat */
export const pantai = (x, z) => { const a = (x - 10) / 230, b = (z - 75) / 128, e = Math.hypot(a, b) || 1e-6, g = Math.hypot(a / 230, b / 128) / e; return (1 - e) / Math.max(g, .002) + 9 * (fbm(x * .018 + 9, z * .018 + 3, 3) - .45) * ss(30, 90, Math.abs(x)) + 1.2 * (vn(x * .11, z * .11) - .5); };
/** jalur pasir rata di antara danau dan laut */
export const JALUR = { z: -44, y: .95 };
export const RATA = [[0, 38.6, 7, .30], [26, 40.2, 6, .34], [-24, 39.4, 6, .32]]; // halaman kecil yang rata di tepi danau: tempat tokoh dan meja
export const ground = (set, x, z) => { if (set !== 'pulau') return 0; const p = pantai(x, z), t = tepi(x, z); let y = p < 0 ? Math.max(-9, p * .16) : 1.15 * ss(0, 9, p) + .7 * ss(8, 30, p) * fbm(x * .05, z * .05, 3); if (z < -30) y += .55 * ss(3, 8, p) * vn(x * .16, z * .3); const b = Math.hypot(x - BUKIT.x, z - BUKIT.z); if (b < BUKIT.r) { const u = Math.max(0, (b - 7) / (BUKIT.r - 7)); y += BUKIT.h * Math.pow(1 - u, 1.5) * (1 + .10 * (fbm(x * .07, z * .07, 3) - .45) * ss(0, .2, u)); y = lerp(BUKIT.h + 1.2, y, ss(5, 10, b)); } // puncak rata; jalur pasir rata tempat narator berjalan
  const bibir = t < 0 ? Math.max(-1.6, -.02 + t * .16) : .02 + .055 * Math.min(t, 6) ; y = lerp(bibir, y, ss(2.5, 9, t)); for (const [a, c, r, h] of RATA) { const d = Math.hypot(x - a, z - c); if (d < r && t > .3) y = lerp(Math.min(h, .02 + .20 * t), y, ss(r * .55, r, d)); } if (z < -30) y = lerp(JALUR.y, y, Math.max(ss(1.0, 2.4, Math.abs(z - JALUR.z)), ss(30, 40, Math.abs(x)))); return y; };
const lerp = (a, b, t) => a + (b - a) * t;
/** puncak bukit granit yang rata */
export const PUNCAK = [BUKIT.x, BUKIT.h + 1.2, BUKIT.z];
/** kerapatan hutan 0..1 */
export const hutan = (x, z) => { const p = pantai(x, z), t = tepi(x, z), b = Math.hypot(x - BUKIT.x, z - BUKIT.z); return ss(8, 14, p) * ss(7, 12, t) * (z < -20 ? ss(-.1, .25, Math.abs(x) / 80 - .85) : 1) * ss(BUKIT.r * .72, BUKIT.r * .95, b) * (1 - (1 - ss(4.5, 8, Math.abs(x + 2))) * (1 - ss(78, 92, z))) * ss(4, 10, Math.hypot(x - 26, z - 43)) * ss(4, 10, Math.hypot(x + 24, z - 42)); };
