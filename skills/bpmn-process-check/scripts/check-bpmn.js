#!/usr/bin/env node
/* Checks a BPMN process page (skill bpmn-process-check, SKILL.md, Step 4).
 *
 * Run:     node check-bpmn.js <page.html> [--out <folder for screenshots>] [--prod <production version>]
 *                                          [--allow <code>:<id>[,<code>:<id>…]]
 * Exit:    0 — no errors; 1 — errors found; 2 — the page does not follow the contract or did not open.
 *
 * Page contract (as in template/bpmn-template.html):
 *   const D={<diagram>:{lanes:[…],dims?:[…],n:[[id,type,lane,col,row,label,status?],…],e:[[from,to,label?],…]}};
 *   const SC=[{d:<diagram>,id,t,do,end,p:[node ids from the start to the end event],c?:<card>}];
 *   type: start | end | task | xor;  status: live | wip (or k) | todo | gap.
 *   dims — the dimensions of the outcome, for example ['Icon','Channel']: the label of every end event must
 *     contain "<dimension>:" for each one. dims:[] — the outcome has one dimension, nothing to check.
 *     No field — a no-dims warning, the page still passes.
 *   In the DOM: g.n[data-id], g.e[data-f][data-t], scenario buttons button[data-id], table rows #rows tr[data-id].
 *
 * The script does not change the page: it reads the file and opens a copy of it in memory.
 * --allow accepts a known deviation (printed as "accepted"); it does not hide it.
 *
 * Playwright is looked up in this order: the node package `playwright` → the path in PLAYWRIGHT_PACKAGE → the
 * package inside python-playwright (<site-packages>/playwright/driver/package). If Chromium does not start the
 * usual way (a sandbox), the script retries with --single-process. Each page gets its own browser: in
 * --single-process mode a second page in the same browser crashes. */
const fs = require('fs'), path = require('path');
function loadPlaywright() {
  try { return require('playwright'); } catch (e) { /* keep looking */ }
  const tries = [];
  if (process.env.PLAYWRIGHT_PACKAGE) tries.push(process.env.PLAYWRIGHT_PACKAGE);
  try {
    const dir = require('child_process').execFileSync('python3', ['-c', 'import playwright,os;print(os.path.dirname(playwright.__file__))'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (dir) tries.push(path.join(dir, 'driver', 'package'));
  } catch (e) { /* no python-playwright */ }
  for (const t of tries) { try { return require(t); } catch (e) { /* next one */ } }
  console.error('Playwright not found. Install the node package `playwright`, or the python package (pip install playwright), or set the package path in PLAYWRIGHT_PACKAGE.');
  process.exit(2);
}
const { chromium } = loadPlaywright();
const SAFE_ARGS = ['--single-process', '--no-zygote', '--disable-gpu'];

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
const file = argv.find((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
if (!file) { console.error('Give the path to the HTML page'); process.exit(2); }
const outDir = opt('--out'), prod = opt('--prod');
const allow = new Set((opt('--allow') || '').split(',').filter(Boolean));

const RANK = { live: 0, k: 1, wip: 1, todo: 2, gap: 3 };
const CARD = /[A-Z]{1,5}-?\d+/;
const found = [];           // {lvl:'E'|'W', code, id, msg}
const add = (lvl, code, id, msg) => found.push({ lvl, code, id, msg });
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

function checkModel(D, SC) {
  const stat = { diagrams: 0, nodes: 0, edges: 0, scenarios: SC.length, ends: 0 }, noDims = [];
  for (const [key, m] of Object.entries(D)) {
    stat.diagrams++; stat.nodes += m.n.length; stat.edges += m.e.length;
    const N = new Map(), out = new Map(), inc = new Map();
    for (const n of m.n) {
      const [id, type, lane, , , label, st] = n;
      if (N.has(id)) add('E', 'dup-id', id, `${key}: node id is repeated`);
      N.set(id, { id, type, lane, label, st }); out.set(id, []); inc.set(id, []);
      if (!['start', 'end', 'task', 'xor'].includes(type)) add('E', 'type', id, `${key}: unknown type "${type}"`);
      if (!(lane >= 0 && lane < m.lanes.length)) add('E', 'lane', id, `${key}: no lane ${lane}`);
      if (st && !(st in RANK)) add('E', 'status', id, `${key}: unknown status "${st}"`);
      if (type === 'task' && !st) add('E', 'no-status', id, `${key}: task "${flat(label)}" has no status`);
      if (st === 'gap' && !CARD.test(label)) add('E', 'gap-card', id, `${key}: gap "${flat(label)}" has no card number in its label`);
      if (type === 'end') stat.ends++;
    }
    for (const [f, t] of m.e) {
      if (!N.has(f) || !N.has(t)) { add('E', 'edge', `${f}>${t}`, `${key}: edge leads to a node that does not exist`); continue; }
      out.get(f).push(t); inc.get(t).push(f);
    }
    const starts = [...N.values()].filter((n) => n.type === 'start'), ends = [...N.values()].filter((n) => n.type === 'end');
    if (!starts.length) add('E', 'no-start', key, 'no start event');
    if (!ends.length) add('E', 'no-end', key, 'no end event');
    for (const n of N.values()) {
      const o = out.get(n.id), i = inc.get(n.id), name = `${key}: "${flat(n.label)}"`;
      if (n.type === 'start' && i.length) add('E', 'start-in', n.id, `${name} — an edge goes into the start event`);
      if (n.type === 'end' && o.length) add('E', 'end-out', n.id, `${name} — an edge goes out of the end event`);
      if (n.type !== 'end' && !o.length) add('E', 'dead-end', n.id, `${name} — dead end: no way out`);
      if (n.type === 'task' && o.length > 1) add('E', 'task-branch', n.id, `${name} — branch without a gateway (${o.length} exits)`);
      if (n.type === 'xor') {
        if (o.length < 2) add('E', 'xor-one-exit', n.id, `${name} — gateway has ${o.length} exit: it needs at least two`);
        const labs = m.e.filter((e) => e[0] === n.id).map((e) => flat(e[2]));
        if (labs.some((l) => !l)) add('E', 'xor-no-label', n.id, `${name} — gateway exit without a label`);
        if (new Set(labs.filter(Boolean)).size < labs.filter(Boolean).length) add('E', 'xor-same-label', n.id, `${name} — two exits with the same label`);
        if (!/\?\s*$/.test(flat(n.label))) add('W', 'xor-not-question', n.id, `${name} — gateway condition is not a question`);
      }
    }
    // the same step drawn in two ways: one copy of the task leads to a gateway, another does not
    const twins = new Map();
    for (const n of N.values()) if (n.type === 'task' && out.get(n.id).length === 1) { const k = flat(n.label).toLowerCase(); twins.set(k, [...(twins.get(k) || []), n]); }
    for (const group of twins.values()) {
      const next = (n) => N.get(out.get(n.id)[0]), withGate = group.find((n) => next(n).type === 'xor');
      if (group.length < 2 || !withGate) continue;
      for (const n of group) {
        const nx = next(n); if (nx.type === 'xor') continue;
        const toEnd = nx.type === 'end';
        add(toEnd ? 'E' : 'W', 'twin-no-gateway', n.id, `${key}: step "${flat(n.label)}" is drawn in two ways: node ${withGate.id} leads to the gateway "${flat(next(withGate).label)}", but here it goes straight to the ${toEnd ? 'end event' : 'task'} "${flat(nx.label)}"${toEnd ? ' — an outcome of the step is lost' : '. Check the outcomes of the step in the code; if the gateway does not ask about the outcome of this step, accept it with --allow'}`);
      }
    }
    // the outcome is declared as a set of dimensions: every end event names each of them
    if (m.dims === undefined) noDims.push(key);
    else if (!Array.isArray(m.dims)) add('E', 'dims', key, `${key}: dims is not a list`);
    else for (const n of ends) {
      const miss = m.dims.filter((d) => !flat(n.label).toLowerCase().includes(flat(d).toLowerCase() + ':'));
      if (miss.length) add('E', 'end-dims', n.id, `${key}: end event "${flat(n.label)}" does not name: ${miss.map((d) => `"${d}:"`).join(', ')} (the outcome is ${m.dims.join(' + ')})`);
    }
    // reachability from the start events and to the end events
    const walk = (from, adj) => { const seen = new Set(from), q = [...from]; while (q.length) for (const x of adj.get(q.pop()) || []) if (!seen.has(x)) { seen.add(x); q.push(x); } return seen; };
    const fromStart = walk(starts.map((n) => n.id), out), toEnd = walk(ends.map((n) => n.id), inc);
    for (const n of N.values()) {
      if (!fromStart.has(n.id)) add('E', 'unreachable', n.id, `${key}: "${flat(n.label)}" cannot be reached from a start event`);
      if (!toEnd.has(n.id)) add('E', 'no-way-to-end', n.id, `${key}: from "${flat(n.label)}" there is no way to an end event`);
    }
    // scenarios of this diagram
    const usedN = new Set(), usedE = new Set(), has = new Set(m.e.map((e) => e[0] + '>' + e[1]));
    for (const s of SC.filter((x) => x.d === key)) {
      const p = s.p, first = N.get(p[0]), last = N.get(p[p.length - 1]);
      if (p.some((id) => !N.has(id))) { add('E', 'sc-node', s.id, `scenario ${s.id}: the path has a node that does not exist`); continue; }
      if (first.type !== 'start') add('E', 'sc-start', s.id, `scenario ${s.id}: the path does not begin with a start event`);
      if (last.type !== 'end') add('E', 'sc-end', s.id, `scenario ${s.id}: the path does not reach an end event`);
      else if (flat(s.end) !== flat(last.label)) add('E', 'sc-end-name', s.id, `scenario ${s.id}: end event is "${flat(s.end)}", but the diagram says "${flat(last.label)}"`);
      p.forEach((id, i) => { usedN.add(id); if (i + 1 < p.length) { const k = id + '>' + p[i + 1]; if (has.has(k)) usedE.add(k); else add('E', 'sc-edge', s.id, `scenario ${s.id}: no edge ${k}`); } });
      s._st = Object.keys(RANK).find((k) => RANK[k] === Math.max(...p.map((id) => RANK[N.get(id).st] || 0)) && (k !== 'k' || p.some((id) => N.get(id).st === 'k')));
      if (RANK[s._st] === RANK.gap && !CARD.test(s.c || '')) add('E', 'sc-gap-card', s.id, `scenario ${s.id}: goes through a gap, but no card (c) is given`);
    }
    for (const n of N.values()) if (!usedN.has(n.id)) add('E', 'uncovered-node', n.id, `${key}: "${flat(n.label)}" is not in any scenario`);
    for (const e of m.e) if (!usedE.has(e[0] + '>' + e[1])) add('W', 'uncovered-edge', e[0] + '>' + e[1], `${key}: branch ${e[0]} → ${e[1]}${e[2] ? ' ("' + e[2] + '")' : ''} is not in any scenario`);
  }
  if (noDims.length) add('W', 'no-dims', '-', `no outcome dimensions (dims) declared for: ${noDims.join(', ')} — cannot check that end event labels are complete. If the outcome has one dimension, use dims:[]`);
  for (const s of SC) if (!D[s.d]) add('E', 'sc-diagram', s.id, `scenario ${s.id}: no diagram "${s.d}"`);
  if (new Set(SC.map((s) => s.id)).size < SC.length) add('E', 'sc-dup', '-', 'scenario ids are repeated');
  return stat;
}

// Geometry in the browser: text on text, text outside its task box, a node on another branch's line.
function geometry({ endIds, minTextPx }) {
  const res = [];
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const hit = (a, b, pad) => a.l < b.r - pad && b.l < a.r - pad && a.t < b.b - pad && b.t < a.b - pad;
  for (const svg of document.querySelectorAll('svg')) {
    if (!svg.querySelector('g.n')) continue;
    const k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;   // px per diagram unit
    // end events are visible without sideways scrolling: neither the window nor the nearest scroll block cuts them off
    let clipL = 0, clipR = document.documentElement.clientWidth;
    for (let a = svg.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') { const r = a.getBoundingClientRect(); clipL = Math.max(clipL, r.left); clipR = Math.min(clipR, r.right); break; }
    const hidden = (endIds[svg.id] || []).filter((id) => { const s = svg.querySelector(`g.n[data-id="${CSS.escape(id)}"] .shape`); if (!s) return false; const b = box(s); return b.r > clipR + 1 || b.l < clipL - 1; });
    if (hidden.length) res.push(['E', 'end-offscreen', svg.id, `${svg.id}: at a window width of ${window.innerWidth} px, ${hidden.length} of ${(endIds[svg.id] || []).length} end events are off screen (${hidden.join(', ')}) — the outcome is not visible without sideways scrolling`]);
    // node labels are readable: a diagram squeezed to the window width does not push the text below the limit
    const sizes = [...svg.querySelectorAll('g.n')].map((g) => g.querySelector('text')).filter(Boolean).map((t) => parseFloat(getComputedStyle(t).fontSize) * k).filter((x) => x > 0);
    const small = sizes.length ? Math.min(...sizes) : minTextPx;
    if (small < minTextPx) res.push(['W', 'text-small', svg.id, `${svg.id}: at a window width of ${window.innerWidth} px node labels are ${small.toFixed(1)} px, below ${minTextPx} px: the diagram is squeezed ${(1 / k).toFixed(1)} times. Use fewer columns or move the shared tail to its own diagram`]);
    const texts = [...svg.querySelectorAll('g.n text, g.e text')].map((t) => ({ t, b: box(t), own: t.closest('g.n,g.e') }));
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const A = texts[i], B = texts[j];
      if (A.own === B.own) continue;
      if (hit(A.b, B.b, 1.5 * k)) res.push(['E', 'text-overlap', (A.own.dataset.id || A.own.dataset.f + '>' + A.own.dataset.t), `${svg.id}: labels overlap: "${A.t.textContent}" and "${B.t.textContent}"`]);
    }
    // label outside the diagram or on a lane header (a narrow rectangle at the left edge)
    const sb = box(svg), heads = [...svg.querySelectorAll(':scope > rect')].filter((r) => r.width.baseVal.value <= 40).map(box);
    for (const T of texts) {
      if (T.b.l < sb.l - 0.5 || T.b.r > sb.r + 0.5 || T.b.t < sb.t - 0.5 || T.b.b > sb.b + 0.5) res.push(['E', 'text-out-of-diagram', T.own.dataset.id || T.own.dataset.f + '>' + T.own.dataset.t, `${svg.id}: label "${T.t.textContent}" goes past the edge of the diagram`]);
      else if (heads.some((h) => hit(T.b, h, 1.5 * k))) res.push(['E', 'text-on-lane-head', T.own.dataset.id || T.own.dataset.f + '>' + T.own.dataset.t, `${svg.id}: label "${T.t.textContent}" overlaps a lane header`]);
    }
    for (const g of svg.querySelectorAll('g.n')) {
      const rect = g.querySelector('rect.shape'); if (!rect) continue;
      const rb = box(rect), tb = box(g.querySelector('text'));
      if (tb.l < rb.l - 0.5 || tb.r > rb.r + 0.5 || tb.t < rb.t - 0.5 || tb.b > rb.b + 0.5) res.push(['E', 'text-out', g.dataset.id, `${svg.id}: text "${g.querySelector('text').textContent}" sticks out of its box`]);
    }
    const shapes = [...svg.querySelectorAll('g.n')].map((g) => ({ id: g.dataset.id, g, b: box(g.querySelector('.shape')), name: g.querySelector('text')?.textContent || g.dataset.id }));
    for (const T of texts) for (const s of shapes) {
      if (T.own === s.g) continue;
      if (hit(T.b, s.b, 1.5 * k)) res.push(['E', 'text-on-shape', s.id, `${svg.id}: label "${T.t.textContent}" overlaps node "${s.name}"`]);
    }
    for (const e of svg.querySelectorAll('g.e')) {
      const p = e.querySelector('path'), len = p.getTotalLength(), m = svg.getScreenCTM();
      for (const T of texts) {
        if (T.own === e || T.own.dataset.id === e.dataset.f || T.own.dataset.id === e.dataset.t) continue;
        for (let d = 0; d <= len; d += 3) {
          const q = p.getPointAtLength(d), x = q.x * m.a + m.e, y = q.y * m.d + m.f;
          if (x > T.b.l + k && x < T.b.r - k && y > T.b.t + k && y < T.b.b - k) { res.push(['W', 'text-on-line', (T.own.dataset.id || T.own.dataset.f + '>' + T.own.dataset.t), `${svg.id}: label "${T.t.textContent}" is crossed by line ${e.dataset.f} → ${e.dataset.t}`]); break; }
        }
      }
      for (const s of shapes) {
        if (s.id === e.dataset.f || s.id === e.dataset.t) continue;
        for (let d = 0; d <= len; d += 3) {
          const q = p.getPointAtLength(d), x = q.x * m.a + m.e, y = q.y * m.d + m.f;
          if (x > s.b.l && x < s.b.r && y > s.b.t && y < s.b.b) { res.push(['E', 'node-on-edge', s.id, `${svg.id}: node "${s.name}" sits on the line of another branch ${e.dataset.f} → ${e.dataset.t}`]); break; }
        }
      }
    }
  }
  return res;
}

(async () => {
  let html;
  try { html = fs.readFileSync(file, 'utf8'); } catch (e) { console.error('Cannot read the file: ' + e.message); process.exit(2); }
  if (!/\bconst D\s*=/.test(html) || !/\bconst SC\s*=/.test(html)) { console.error('The page does not follow the contract: it needs `const D=` and `const SC=` (see the header of this script)'); process.exit(2); }
  const probe = html.replace(/\bconst D\s*=/, 'const D=window.__D=').replace(/\bconst SC\s*=/, 'const SC=window.__SC=');
  const jsErrors = [], browsers = [];
  let safe = false;   // true — the usual launch failed, use SAFE_ARGS
  const b = { close: async () => { for (const x of browsers) await x.close().catch(() => {}); } };
  const open = async (o) => {
    let last;
    for (const args of safe ? [SAFE_ARGS] : [null, SAFE_ARGS]) {
      const errs = [];
      try {
        const br = await chromium.launch(args ? { args } : {}); browsers.push(br);
        const p = await br.newPage(o); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
        await p.setContent(probe, { waitUntil: 'load' });
        jsErrors.push(...errs); p.on('pageerror', (e) => jsErrors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') jsErrors.push(m.text()); });
        return p;
      } catch (e) { last = e; safe = true; }
    }
    console.error('Chromium could not open the page: ' + String(last && last.message || last).split('\n')[0]); await b.close(); process.exit(2);
  };

  const p = await open({ viewport: { width: 1300, height: 900 } });
  const model = await p.evaluate(() => (window.__D && window.__SC ? { D: window.__D, SC: window.__SC.map((s) => ({ ...s })) } : null));
  if (!model) { console.error('Could not read the model: ' + (jsErrors[0] || 'D and SC are not declared on load')); await b.close(); process.exit(2); }
  const stat = checkModel(model.D, model.SC);

  // freshness: version and date of the check against production
  const fresh = await p.evaluate(() => document.querySelector('meta[name="bpmn:verified"]')?.content || '');
  if (!fresh) add('W', 'no-verified', '-', 'no <meta name="bpmn:verified" content="version · date · commit"> — cannot check how fresh the diagram is');
  else if (prod && !fresh.split('·').map((x) => x.trim()).includes(prod)) add('E', 'stale', '-', `the diagram was checked against "${fresh}", but production is ${prod}`);
  if (prod && !fresh) { const head = await p.evaluate(() => document.body.innerText.slice(0, 1500)); if (!head.includes(prod)) add('E', 'stale', '-', `the page header does not name production version ${prod}`); }

  // highlight: each scenario lights as many nodes as its path has, and one edge fewer; readiness in the table is the furthest status on the path
  for (const s of model.SC) {
    if (!model.D[s.d]) continue;
    const r = await p.evaluate(({ id, d }) => {
      const btn = document.querySelector(`button[data-id="${CSS.escape(id)}"]`); if (!btn) return null;
      btn.click();
      const svg = document.getElementById(d), row = document.querySelector(`#rows tr[data-id="${CSS.escape(id)}"]`);
      const out = { n: svg.querySelectorAll('.n.on').length, e: svg.querySelectorAll('.e.on').length, other: document.querySelectorAll('.n.on,.e.on').length, st: row?.querySelector('.st')?.className || '', row: !!row, pressed: btn.getAttribute('aria-pressed') };
      btn.click(); out.left = document.querySelectorAll('.n.on,.e.on').length; return out;
    }, s);
    if (!r) { add('E', 'ui-button', s.id, `scenario ${s.id}: no button to select it`); continue; }
    if (r.n !== s.p.length || r.e !== s.p.length - 1) add('E', 'ui-highlight', s.id, `scenario ${s.id}: ${r.n} nodes and ${r.e} edges are highlighted, expected ${s.p.length} and ${s.p.length - 1}`);
    if (r.other !== r.n + r.e) add('E', 'ui-highlight-other', s.id, `scenario ${s.id}: the highlight touched another diagram`);
    if (r.left) add('E', 'ui-toggle', s.id, `scenario ${s.id}: a second click does not clear the highlight`);
    if (!r.row) add('E', 'ui-row', s.id, `scenario ${s.id}: no row in the scenario table`);
    else if (s._st && !r.st.split(/\s+/).some((c) => RANK[c] === RANK[s._st])) add('E', 'ui-readiness', s.id, `scenario ${s.id}: readiness in the table is "${r.st}", the furthest status on the path is "${s._st}"`);
  }
  const endIds = Object.fromEntries(Object.entries(model.D).map(([k, m]) => [k, m.n.filter((n) => n[1] === 'end').map((n) => n[0])]));
  for (const [lvl, code, id, msg] of await p.evaluate(geometry, { endIds, minTextPx: 9 })) add(lvl, code, id, msg);
  const shots = [];
  if (outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    for (const key of Object.keys(model.D)) { const f = path.join(outDir, `bpmn-${key}.png`); await (await p.$('#' + key)).screenshot({ path: f }); shots.push(f); }
  }

  // phone at 390 px and dark theme
  const q = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  const m = await q.evaluate(() => {
    const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const cs = getComputedStyle(document.body);
    return { sw: document.documentElement.scrollWidth, bg: lum(cs.backgroundColor), ink: lum(cs.color), small: [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().height < 32).length };
  });
  if (m.sw > 390) add('E', 'scroll-390', '-', `at 390 px the page is wider than the screen: ${m.sw} px (the diagram must scroll inside its own block)`);
  const contrast = (Math.max(m.bg, m.ink) + 0.05) / (Math.min(m.bg, m.ink) + 0.05);
  if (m.bg > 0.2) add('E', 'dark-theme', '-', 'in the dark theme the page background stayed light');
  if (contrast < 4.5) add('E', 'dark-contrast', '-', `in the dark theme the text contrast is ${contrast.toFixed(1)} — below 4.5`);
  if (m.small) add('W', 'tap-size', '-', `buttons shorter than 32 px on a phone: ${m.small}`);
  if (outDir) { const f = path.join(outDir, 'bpmn-390-dark.png'); await q.screenshot({ path: f, fullPage: true }); shots.push(f); }
  for (const e of [...new Set(jsErrors)]) add('E', 'js-error', '-', 'JS error: ' + e);
  await b.close();

  // report
  const key = (f) => `${f.code}:${f.id}`, accepted = found.filter((f) => allow.has(key(f)));
  const errs = found.filter((f) => f.lvl === 'E' && !allow.has(key(f))), warns = found.filter((f) => f.lvl === 'W' && !allow.has(key(f)));
  console.log(`Page: ${file}`);
  console.log(`Diagrams ${stat.diagrams}, nodes ${stat.nodes}, edges ${stat.edges}, end events ${stat.ends}, scenarios ${stat.scenarios}. Checked against production: ${fresh || 'not stated'}`);
  const by = {}; for (const s of model.SC) by[s._st || '?'] = (by[s._st || '?'] || 0) + 1;
  console.log('Scenario readiness: ' + Object.entries(by).map(([k, v]) => `${k} — ${v}`).join(', '));
  const show = (title, list) => { if (list.length) { console.log(`\n${title} (${list.length}):`); for (const f of list) console.log(`  [${key(f)}] ${f.msg}`); } };
  show('ERRORS', errs); show('Warnings', warns); show('Accepted with --allow', accepted);
  for (const a of allow) if (!found.some((f) => key(f) === a)) console.log(`\n  --allow ${a}: this deviation is gone — remove it from the command`);
  if (shots.length) console.log('\nScreenshots — open and look at each one:\n  ' + shots.join('\n  '));
  console.log(`\nResult: ${errs.length ? 'FAILED' : 'passed'} — errors ${errs.length}, warnings ${warns.length}, accepted ${accepted.length}`);
  process.exit(errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
