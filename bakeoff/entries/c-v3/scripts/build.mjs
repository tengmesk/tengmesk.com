// Assembles out/ from src/ and the whereabouts file. No bundler, no framework.
//   node scripts/build.mjs
// Env: TODAY=YYYY-MM-DD   pretend it is another day (for testing the no-JS fallback)
//      WHEREABOUTS=path   read another whereabouts file
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);
const text = (p) => readFile(p, 'utf8');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- where he is: the repo's live file if this folder still sits in the repo, else the local copy
const source = [process.env.WHEREABOUTS, at('../../../assets/whereabouts.yaml'), at('data/whereabouts.yaml')].find((p) => p && existsSync(p));
const raw = yaml.load(await text(source), { schema: yaml.JSON_SCHEMA }); // keeps dates as strings
const data = { updated: raw.updated, base: raw.base, now: raw.now, next: raw.next };

// Local time is only shown for places we are sure about.
const ZONES = {
  city: { London: 'Europe/London', Chester: 'Europe/London', Manchester: 'Europe/London', Tbilisi: 'Asia/Tbilisi', Istanbul: 'Europe/Istanbul', Miami: 'America/New_York', 'New York': 'America/New_York', 'Los Angeles': 'America/Los_Angeles', 'San Francisco': 'America/Los_Angeles', Berlin: 'Europe/Berlin', Paris: 'Europe/Paris', Dubai: 'Asia/Dubai' },
  country: { GB: 'Europe/London', GE: 'Asia/Tbilisi', TR: 'Europe/Istanbul', DE: 'Europe/Berlin', FR: 'Europe/Paris', IT: 'Europe/Rome', ES: 'Europe/Madrid', AT: 'Europe/Vienna', CH: 'Europe/Zurich', NL: 'Europe/Amsterdam', IE: 'Europe/Dublin' },
};
const cities = [{ city: data.base }, data.now, ...(data.next || [])].filter(Boolean);
const zones = Object.fromEntries(cities.map((c) => [c.city, ZONES.city[c.city] || ZONES.country[c.country]]).filter(([, z]) => z));

const wbSrc = await text(at('src/whereabouts.js'));
const whereabouts = new Function(`${wbSrc}; return whereabouts;`)();
const renderSrc = await text(at('src/tracker-view.js'));
const trackerView = new Function(`${renderSrc}; return trackerView;`)();
const today = process.env.TODAY || new Date().toISOString().slice(0, 10);
const w = whereabouts(data, today);
const view = trackerView(w, data.base);

// ---- page
const js = [wbSrc, renderSrc, await text(at('src/main.js'))].join('\n')
  .replace('"__WHEREABOUTS__"', () => JSON.stringify({ ...data, zones }).replace(/</g, '\\u003c'));
let html = await text(at('src/index.html'));
const css = (await text(at('src/styles.css'))).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n');
const tokens = { CSS: css, JS: js, CITY: esc(w.city), TRACKER_PANEL: view, YEAR: today.slice(0, 4) };
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in tokens)) throw new Error(`Unknown token ${m}`); return tokens[k]; });

await rm(at('out'), { recursive: true, force: true });
await mkdir(at('out/assets'), { recursive: true });
for (const d of ['img', 'fonts', 'logos']) await cp(at('src', d), at('out/assets', d), { recursive: true });
await cp(at('src/favicon.svg'), at('out/assets/favicon.svg'));
await writeFile(at('out/index.html'), html);

// ---- refuse to ship a broken build
const refs = [...html.matchAll(/(?:src|href|srcset|imagesrcset)="([^"]+)"|url\(["']?([^)"']+)/g)]
  .flatMap((m) => (m[1] || m[2]).split(',').map((s) => s.trim().split(' ')[0]))
  .filter((u) => u && !/^(https?:|mailto:|#|data:)/.test(u));
const problems = [];
for (const u of new Set(refs)) {
  if (u.startsWith('/')) problems.push(`absolute path: ${u}`);
  else if (!existsSync(at('out', u))) problems.push(`missing file: ${u}`);
}
const used = new Set(refs.map((u) => path.normalize(u)));
for (const f of await readdir(at('out'), { recursive: true, withFileTypes: true })) {
  const rel = path.relative(at('out'), path.join(f.parentPath ?? f.path, f.name));
  if (f.name.startsWith('_')) problems.push(`underscore name: ${rel}`);
  if (f.isFile() && rel !== 'index.html' && !used.has(rel) && !/og\.jpg|OFL\.txt/.test(rel)) await rm(at('out', rel));
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Built out/ (${(html.length / 1024).toFixed(0)} KB html). Whereabouts: ${path.relative(process.cwd(), source)}; ${today}: ${w.city}`);
