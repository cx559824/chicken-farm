// The flock month by month as an SVG string. Used by the 3D page, the how-to page and the private companion.
export const SERIES = [['hens', 'Grown hens and rooster', '#3987e5'], ['growing', 'Growing birds, 2 to 6 months', '#d95926'], ['chicks', 'Chicks under 2 months', '#199e70']];
const value = (r, k) => (k === 'hens' ? r.hens + r.roosters : r[k]);
export function flockSvg(rows, { month = 0, w = 720, h = 260 } = {}) {
  const l = 30, b = h - 24, max = Math.ceil(Math.max(...rows.map(r => r.grown + r.chicks)) / 10) * 10, slot = (w - l - 4) / rows.length, y = v => b - (v / max) * (b - 10);
  const bars = rows.map((r, i) => { let base = 0; const x = l + slot * i, stack = SERIES.map(([k, , c]) => { const v = value(r, k), a = y(base + v), z = y(base); base += v; return v > 0.2 ? `<rect x="${(x + 1).toFixed(1)}" y="${(a + 1).toFixed(1)}" width="${(slot - 2).toFixed(1)}" height="${Math.max(0.5, z - a - 1).toFixed(1)}" fill="${c}"/>` : ''; }).join('');
    return `<g opacity="${month && month !== r.m ? 0.45 : 1}">${stack}<rect x="${x.toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${b}" fill="transparent"><title>Month ${r.m}: ${SERIES.map(([k, n]) => `${Math.round(value(r, k))} ${n.toLowerCase()}`).join(', ')}</title></rect></g>`; }).join('');
  const grid = []; for (let v = 0; v <= max; v += max > 30 ? 20 : 10) grid.push(`<path d="M${l} ${y(v)}H${w - 4}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Birds on the farm in each month"><g class="ax">${grid.join('')}${rows.filter(r => r.m === 1 || r.m % 6 === 0).map(r => `<text x="${(l + slot * (r.m - 0.5)).toFixed(1)}" y="${b + 17}" text-anchor="middle">${r.m}</text>`).join('')}</g>${bars}</svg>`;
}
