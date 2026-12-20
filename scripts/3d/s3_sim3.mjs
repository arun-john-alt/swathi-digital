import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
// the motion half of girl3d.js has no need of three: cut the imports so node can load it
const src = readFileSync(process.argv[2], 'utf8').replace(/^import .*$/gm, '');
const tmp = process.argv[3]; writeFileSync(tmp, src);
const { newMotion, stepMotion } = await import(pathToFileURL(tmp).href);
for (const dt of [1 / 60, 0.05]) {
  const s = newMotion(); let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3 / dt; i++) stepMotion(s, dt, rnd);
  s.side = -1; s.want = -0.3; s.stopAge = 0; s.gKind = 'present'; s.gAge = -0.15; s.hop = 0; s.moved = 1;
  const rows = []; let bad = 0; const max = {};
  for (let i = 0; i < 5 / dt; i++) { const p = stepMotion(s, dt, rnd); const t = (i + 1) * dt;
    for (const [n, r] of Object.entries(p.bones)) for (const v of r) { if (!Number.isFinite(v)) bad++; max[n] = Math.max(max[n] || 0, Math.abs(v)); }
    if ([0.3, 0.6, 1, 2, 3, 4.5].some((q) => Math.abs(t - q) < dt / 2)) rows.push(`t ${t.toFixed(2)} armL z ${p.bones.armL[2].toFixed(2)} x ${p.bones.armL[0].toFixed(2)} | armR z ${p.bones.armR[2].toFixed(2)} x ${p.bones.armR[0].toFixed(2)} | y ${(p.y + 0.75).toFixed(3)}`); }
  console.log('dt', dt.toFixed(3), 'bad', bad, '\n ' + rows.join('\n '), '\n max', Object.entries(max).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' '));
}
