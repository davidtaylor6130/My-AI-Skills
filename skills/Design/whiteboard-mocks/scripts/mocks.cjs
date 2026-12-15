#!/usr/bin/env node
// One CLI for a mock round. Needs Node 18+ and playwright-core (set PW=/path/to/playwright-core if it is not findable).
//   render   <dir> [ids...]        <dir>/out/<id>.html -> png/<id>-<theme>.png (2x) and rows/<band>-<k>-<theme>.jpg; PROBLEM lines
//   sim      <round> <band>        how far each mockup is from the base; FLAG when outside the band's range
//   sheet    <round> <band|base>   sheets/<x>.html and .png: the rows (first theme) with titles, to show the owner
//   layout   <round>               board/board.json (neutral elements) and board/board.html (a local board anyone can open)
//   ops      <round> --batch K --id N --y Y [--meta F --meta-version V]   claude.ai Whiteboard db_write ops for batch K
//   selftest                       builds example rounds (phone and desktop) in a temp dir and checks every command
// A round dir holds round.json, base/, refs/ (optional), one dir per band, sheets/, board/. Contract for mockup files:
// references/house.md.
const fs = require('fs'), path = require('path'), os = require('os');

const GAP = 40, CAP = 124;                        // gap between units; room for captions under the first theme's row
// Coarse distance from the base: % of blocks (unit cut into w/8 x h/8) whose grey level differs by more than 10.
// Measured on a 125-phone round (medians 95:5 90:17 75:29 60:38). 50 and 25 are first guesses: recalibrate.
// ponytail: a flag for looking, not a judge; a 95 that pushes everything down a row scores high.
const RANGE = { 95: [0, 20], 90: [5, 30], 75: [28, 45], 60: [32, 100], 50: [36, 100], 25: [44, 100] };
const NAMES = { 95: 'small optimisations', 90: 'one area changed', 75: 'two or three areas', 50: 'a new layout', 25: 'a new idea' };
const bandName = b => `${b}% similar${NAMES[b] ? ': ' + NAMES[b] : ''}`;

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (d !== undefined) return d; throw e; } };
const cfg = r => Object.assign({ title: 'Versions', bands: ['95', '90', '75', '50', '25'], themes: ['light', 'dark'] }, readJSON(path.join(r, 'round.json'), {}));
const ls = (d, re) => { try { return fs.readdirSync(d).filter(f => re.test(f)).sort(); } catch { return []; } };
const dim = f => { const b = fs.readFileSync(f); if (b.toString('ascii', 1, 4) !== 'PNG') throw new Error(f + ' is not a PNG'); return [b.readUInt32BE(16) / 2, b.readUInt32BE(20) / 2]; };
const unit = r => { const c = cfg(r); return dim(path.join(r, 'base', 'png', `00-${c.themes[0]}.png`)); };
const colsFor = (r, w) => cfg(r).cols || (w <= 500 ? 5 : w <= 900 ? 3 : w <= 1300 ? 2 : 1);
const basePngs = r => { const t = cfg(r).themes, k = f => [f.replace(/-[a-z]+\.png$/, ''), t.indexOf(f.match(/-([a-z]+)\.png$/)[1])];
  return ls(path.join(r, 'base', 'png'), /\.png$/).sort((a, b) => { const [x, i] = k(a), [y, j] = k(b); return x < y ? -1 : x > y ? 1 : i - j; }); };
const bandIds = dir => ls(path.join(dir, 'out'), /^[\w]+-\d+\.html$/).map(f => f.slice(0, -5));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function pw() {
  for (const n of [process.env.PW, 'playwright-core', 'playwright']) {
    if (!n) continue;
    for (const from of [process.cwd(), __dirname]) { try { return require(require.resolve(n, { paths: [from] })); } catch {} }
  }
  throw new Error('playwright-core not found: npm i playwright-core, or set PW=/path/to/node_modules/playwright-core');
}
function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  const H = os.homedir(), hits = [];
  for (const root of [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(H, 'Library/Caches/ms-playwright'), path.join(H, '.cache/ms-playwright'), path.join(H, 'AppData/Local/ms-playwright'), '/opt/pw-browsers'])
    for (const d of ls(root || '', /^chromium/).reverse()) for (const s of ls(path.join(root, d), /^chrome/))
      for (const f of ['chrome-headless-shell', 'headless_shell', 'chrome', 'chrome.exe', 'headless_shell.exe']) hits.push(path.join(root, d, s, f));
  return hits.find(f => fs.existsSync(f) && fs.statSync(f).isFile());      // undefined: let Playwright use its own default
}
const launch = () => pw().chromium.launch({ executablePath: chromePath() });

async function render(dir, ids) {
  dir = path.resolve(dir);
  const c = cfg(path.dirname(dir));
  ids = ids.length ? ids : ls(path.join(dir, 'out'), /\.html$/).map(f => f.slice(0, -5));
  for (const d of ['png', 'rows']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const b = await launch(), p = await b.newPage({ viewport: { width: 3000, height: 2000 }, deviceScaleFactor: 2 });
  let problems = 0;
  for (const id of ids) {
    await p.goto('file://' + path.join(dir, 'out', id + '.html'));
    for (const theme of c.themes) {
      const out = await p.evaluate(theme => {
        document.documentElement.dataset.theme = theme;
        const m = document.querySelector('[data-mock]') || document.body.firstElementChild, o = [];
        if (!m) return ['no [data-mock] element'];
        const say = (e, what) => o.push(`${what}: <${e.tagName.toLowerCase()} class="${e.className}"> "${e.textContent.trim().slice(0, 40)}"`);
        for (const e of m.querySelectorAll('*')) {
          if (e instanceof SVGElement) continue;
          const s = getComputedStyle(e);
          if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth) say(e, 'cut short with …');
          else if (e.scrollWidth > e.clientWidth + 1 && s.overflowX === 'visible' && e.clientWidth) say(e, 'runs off sideways');
        }
        for (const f of [m, ...m.querySelectorAll('[data-safe-bottom]')]) {
          const safe = +f.dataset.safeBottom, sc = f.querySelector('[data-scroll]');
          if (!safe || 'fold' in f.dataset || !sc) continue;
          const last = [...sc.children].filter(e => e.tagName !== 'STYLE' && e.tagName !== 'SCRIPT').pop();
          const over = last ? Math.round(last.getBoundingClientRect().bottom - (f.getBoundingClientRect().bottom - safe)) : 0;
          if (over > 0) o.push(`content runs ${over}px under the bottom ${safe}px (tab bar or home bar)`);
        }
        return o.slice(0, 6);
      }, theme);
      for (const o of out) { console.log('PROBLEM', id, theme, o); problems++; }
      const m = p.locator('[data-mock]').first();
      await ((await m.count()) ? m : p.locator('body > *').first()).screenshot({ path: path.join(dir, 'png', `${id}-${theme}.png`) });
    }
  }
  const all = bandIds(dir);
  if (all.length) {
    const [w, h] = dim(path.join(dir, 'png', `${all[0]}-${c.themes[0]}.png`)), cols = colsFor(path.dirname(dir), w);
    const rp = await b.newPage({ viewport: { width: cols * w + (cols - 1) * GAP, height: h }, deviceScaleFactor: 2 });
    for (let k = 0; k * cols < all.length; k++) for (const t of c.themes) {
      const row = all.slice(k * cols, k * cols + cols), f = path.join(dir, '_row.html');
      fs.writeFileSync(f, `<body style="margin:0;background:#C9CCD0;display:flex;gap:${GAP}px">${row.map(i => `<img src="file://${path.join(dir, 'png', `${i}-${t}.png`)}" style="width:${w}px;height:${h}px">`).join('')}</body>`);
      await rp.goto('file://' + f);
      await rp.screenshot({ path: path.join(dir, 'rows', `${row[0].split('-')[0]}-${k + 1}-${t}.jpg`), type: 'jpeg', quality: 82 });
    }
    fs.rmSync(path.join(dir, '_row.html'), { force: true });
  }
  await b.close();
  console.log(`rendered ${ids.length} x ${c.themes.length} themes, ${problems} PROBLEM lines`);
  return problems;
}

async function sim(round, band) {
  round = path.resolve(round);
  const c = cfg(round), t = c.themes[0], [w, h] = unit(round), [lo, hi] = RANGE[band] || [0, 100];
  const data = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const b = await launch(), p = await b.newPage(), got = {};
  const base = data(path.join(round, 'base', 'png', `00-${t}.png`));
  for (const id of bandIds(path.join(round, band))) {
    got[id] = await p.evaluate(async ([a, z, w, h]) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
      const grey = async src => { const i = new Image(); i.src = src; await i.decode(); x.clearRect(0, 0, w, h); x.drawImage(i, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h).data, g = []; for (let k = 0; k < w * h; k++) g.push(.299 * d[4 * k] + .587 * d[4 * k + 1] + .114 * d[4 * k + 2]); return g; };
      const A = await grey(a), B = await grey(z); let n = 0;
      for (let k = 0; k < A.length; k++) if (Math.abs(A[k] - B[k]) > 10) n++;
      return 100 * n / A.length;
    }, [base, data(path.join(round, band, 'png', `${id}-${t}.png`)), Math.round(w / 8), Math.round(h / 8)]);
    const d = got[id];
    console.log(`${id} ${d.toFixed(0).padStart(4)}${d < lo || d > hi ? `  FLAG: outside ${lo}-${hi}, look at it` : ''}`);
  }
  await b.close();
  const v = Object.values(got).sort((a, b) => a - b);
  if (v.length) console.log(`band ${band} median ${v[v.length >> 1].toFixed(0)} (range ${lo}-${hi})`);
  return got;
}

async function sheet(round, which) {
  round = path.resolve(round);
  const c = cfg(round), t = c.themes[0], outDir = path.join(round, 'sheets');
  fs.mkdirSync(outDir, { recursive: true });
  let body;
  if (which === 'base') {
    const items = ls(path.join(round, 'refs'), /\.(png|jpe?g)$/i).map(f => [path.join(round, 'refs', f), 'Today: ' + f.replace(/\.\w+$/, '')])
      .concat(basePngs(round).map(f => [path.join(round, 'base', 'png', f), 'Base: ' + f.slice(0, -4)]));
    body = `<h3>${esc(c.title)}: base</h3><div class="g">${items.map(([f, l]) => `<figure><img src="${f}"><figcaption>${esc(l)}</figcaption></figure>`).join('')}</div>`;
  } else {
    const dir = path.join(round, which), man = readJSON(path.join(dir, 'manifest.json'), []);
    const [w] = unit(round), cols = colsFor(round, w);
    body = `<h3>${esc(bandName(which))}</h3>` + ls(path.join(dir, 'rows'), new RegExp(`-${t}\\.jpg$`)).sort((a, b) => parseInt(a.split('-')[1]) - parseInt(b.split('-')[1])).map((f, k) =>
      `<img class="row" src="${path.join(dir, 'rows', f)}"><div class="c" style="grid-template-columns:repeat(${cols},1fr)">${man.slice(k * cols, k * cols + cols).map(m => `<p><b>${esc(m.id)}</b> ${esc(m.title)}</p>`).join('')}</div>`).join('');
  }
  const css = 'body{margin:0;font-family:var(--font-sans,system-ui,sans-serif);color:var(--foreground,#111)}h3{margin:0 0 8px;font-size:15px}' +
    '.row{width:100%;display:block;border-radius:6px}.c{display:grid;gap:8px;margin:4px 0 14px;font-size:12px;line-height:1.3;color:var(--muted-foreground,#555)}' +
    '.c p{margin:0}.c b{color:var(--foreground,#111)}.g{display:flex;gap:10px;flex-wrap:wrap}.g img{width:170px;display:block;border-radius:6px}.g figure{margin:0;font-size:12px;width:170px}';
  const html = path.join(outDir, which + '.html');
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
  const b = await launch(), p = await b.newPage({ viewport: { width: 728, height: 400 }, deviceScaleFactor: 2 });
  await p.goto('file://' + html); await p.screenshot({ path: html.replace(/\.html$/, '.png'), fullPage: true }); await b.close();
  console.log(html + '\n' + html.replace(/\.html$/, '.png'));
}

function layout(round) {
  round = path.resolve(round);
  const c = cfg(round), [w, h] = unit(round), cols = colsFor(round, w), W = cols * w + (cols - 1) * GAP, T = c.themes.length;
  const els = [], units = [], rel = f => path.relative(round, f);
  els.push({ type: 'text', size: 'title', text: `${c.title}`, x: 0, y: 0 });
  const head = ls(path.join(round, 'refs'), /\.(png)$/i).map(f => [path.join(round, 'refs', f), 'Today: ' + f.replace(/\.\w+$/, '')])
    .concat(basePngs(round).map(f => [path.join(round, 'base', 'png', f), 'Base: ' + f.slice(0, -4)]));
  let x = 0;
  for (const [f, label] of head) {
    const [iw, ih] = dim(f), sw = Math.round(iw * h / ih);           // every head picture at the unit's height
    els.push({ type: 'image', src: rel(f), alt: label, x, y: 300, w: sw, h });
    els.push({ type: 'text', size: 'small', wrap: sw, text: label, x, y: 300 + h + 14 });
    units.push({ id: label, x, y: 300, w: sw, h });
    x += sw + GAP;
  }
  const tall = T * h + (T - 1) * (CAP + 14), pitch = tall + 298, y1 = 300 + h + 400;
  c.bands.filter(bd => fs.existsSync(path.join(round, bd, 'rows'))).forEach((bd, k) => {
    const dir = path.join(round, bd), man = readJSON(path.join(dir, 'manifest.json'), []), y0 = y1 + k * pitch;
    const rows = ls(path.join(dir, 'rows'), new RegExp(`-${c.themes[0]}\\.jpg$`)).length;
    els.push({ type: 'container', text: bandName(bd), x: -60, y: y0 - 110, w: rows * (W + GAP) - GAP + 120, h: tall + 188 });
    c.themes.forEach((t, ti) => { for (let r = 0; r < rows; r++)
      els.push({ type: 'image', src: rel(path.join(dir, 'rows', `${bd}-${r + 1}-${t}.jpg`)), alt: `${bd} row ${r + 1}, ${t}`, x: r * (W + GAP), y: y0 + ti * (h + CAP + 14), w: W, h }); });
    man.forEach((m, i) => { const r = Math.floor(i / cols), j = i % cols;
      c.themes.forEach((t, ti) => units.push({ id: m.id, x: r * (W + GAP) + j * (w + GAP), y: y0 + ti * (h + CAP + 14), w, h }));
      els.push({ type: 'text', size: 'small', wrap: w, text: `**${m.id}** ${m.title}\n${m.change}`, x: r * (W + GAP) + j * (w + GAP), y: y0 + h + 14 }); });
  });
  const bd = path.join(round, 'board'); fs.mkdirSync(bd, { recursive: true });
  const board = { title: c.title, unit: [w, h], cols, elements: els, units };
  fs.writeFileSync(path.join(bd, 'board.json'), JSON.stringify(board, null, 1));
  const tpl = fs.readFileSync(path.join(__dirname, '..', 'templates', 'board.html'), 'utf8');
  fs.writeFileSync(path.join(bd, 'board.html'), tpl.replace('/*BOARD*/', () => JSON.stringify(board).replace(/</g, '\\u003c')));
  console.log(`${path.join(bd, 'board.json')}\n${path.join(bd, 'board.html')}\n${els.length} elements, unit ${w}x${h}, ${cols} per row, row ${W} wide`);
  return els;
}

function ops(round, a) {
  round = path.resolve(round);
  const board = readJSON(path.join(round, 'board', 'board.json')), up = readJSON(path.join(round, 'board', 'uploads.json'), {});
  const per = 49, batches = Math.ceil(board.elements.length / per), k = a.batch;
  if (!(k >= 0 && k < batches)) throw new Error(`--batch must be 0..${batches - 1}`);
  const ids = board.elements.map((_, i) => `e${a.id + i}`), out = [];
  board.elements.forEach((e, i) => { if (Math.floor(i / per) !== k) return;
    const d = Object.assign({}, e, { y: e.y + a.y });
    if (d.type === 'image') { if (!up[e.src]) throw new Error(`no uploaded url for ${e.src} in board/uploads.json`); d.src = up[e.src]; }
    out.push({ op: 'set', path: `elements/${ids[i]}`, data: d }); });
  if (a.meta) { const m = readJSON(a.meta), order = (m.data || m).order || [];
    out.push({ op: 'update', path: 'board/meta', ifVersion: a.metaVersion, data: { order: order.concat(ids.slice(0, (k + 1) * per)) } }); }
  console.error(`batch ${k + 1} of ${batches}; ids e${a.id}..e${a.id + board.elements.length - 1}`);
  return out;
}

async function selftest() {
  const assert = require('assert'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mocks-')), house = path.join(__dirname, '..', 'examples', 'house');
  const css = `<link rel="stylesheet" href="file://${path.join(house, 'house.css')}">`;
  const phone = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8">${css}</head><body><div class="phone" data-mock data-safe-bottom="84"${extra}><div class="bar">Title</div><div class="sc" data-scroll>${body}</div><div class="tabs">Tabs</div></div></body></html>`;
  const desk = body => `<!doctype html><html><head><meta charset="utf-8">${css}</head><body><div class="window" data-mock><div class="bar">Window</div><div class="sc" data-scroll>${body}</div></div></body></html>`;
  for (const [name, make, n] of [['phone', phone, 7], ['desk', desk, 3]]) {
    const r = path.join(tmp, name), put = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
    put(path.join(r, 'round.json'), JSON.stringify({ title: name + ' test', bands: ['90'] }));
    put(path.join(r, 'base/out/00.html'), make('<div class="card">Base card</div>'));
    for (let i = 1; i <= n; i++) put(path.join(r, `90/out/90-0${i}.html`), make(`<div class="card" style="height:${60 * i}px">Version ${i}</div>`));
    put(path.join(r, '90/manifest.json'), JSON.stringify([...Array(n)].map((_, i) => ({ id: `90-0${i + 1}`, title: `V${i + 1}`, change: 'Taller card.' }))));
    assert.strictEqual(await render(path.join(r, 'base'), []), 0);
    await render(path.join(r, '90'), []);
    const [w, h] = unit(r), cols = colsFor(r, w);
    assert.deepStrictEqual(dim(path.join(r, '90/png/90-01-dark.png')), [w, h]);
    const rowW = cols * w + (cols - 1) * GAP, jpg = fs.readFileSync(path.join(r, '90/rows/90-1-light.jpg'));
    assert.ok(jpg.length > 1000, 'row written');
    const d = await sim(r, '90'); assert.ok(d[`90-0${n}`] > d['90-01'], 'distance grows with the change');
    await sheet(r, '90'); await sheet(r, 'base');
    const els = layout(r);
    fs.writeFileSync(path.join(r, 'board/uploads.json'), JSON.stringify(Object.fromEntries(els.filter(e => e.src).map(e => [e.src, 'https://x/' + e.src]))));
    fs.writeFileSync(path.join(r, 'm.json'), '{"order":["e1"]}');
    const o = ops(r, { batch: 0, id: 5, y: 1000, meta: path.join(r, 'm.json'), metaVersion: 3 });
    const img = o.find(x => x.data && x.data.alt === '90 row 1, light');
    assert.strictEqual(img.data.w, rowW); assert.ok(img.data.src.startsWith('https://x/'));
    assert.deepStrictEqual(o[o.length - 1].data.order.slice(0, 2), ['e1', 'e5']);
    if (name === 'phone') { assert.deepStrictEqual([w, h, cols, rowW], [393, 852, 5, 2125]); }
    else { assert.deepStrictEqual([w, cols, rowW], [1280, 2, 2600]); }
    console.log(`ok ${name}: unit ${w}x${h}, ${cols} per row, row ${rowW}`);
  }
  // A cut-short label and content under the tab bar must be reported.
  const r = path.join(tmp, 'bad'); fs.mkdirSync(path.join(r, 'base/out'), { recursive: true });
  fs.writeFileSync(path.join(r, 'base/out/00.html'), phone('<div class="card" style="height:900px"><div style="width:60px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">A long label here</div></div>'));
  const bad = await render(path.join(r, 'base'), []);
  assert.strictEqual(bad, 4, 'two problems in each of two themes');
  console.log('selftest passed:', tmp);
}

const [cmd, ...rest] = process.argv.slice(2), flag = n => { const i = rest.indexOf('--' + n); return i < 0 ? undefined : rest.splice(i, 2)[1]; };
const run = {
  render: () => render(rest[0], rest.slice(1)), sim: () => sim(rest[0], rest[1]), sheet: () => sheet(rest[0], rest[1]), layout: () => layout(rest[0]),
  ops: () => { const a = { batch: +flag('batch'), id: +(flag('id') || 1), y: +(flag('y') || 0), meta: flag('meta'), metaVersion: +flag('meta-version') }; console.log(JSON.stringify(ops(rest[0], a))); },
  selftest,
}[cmd];
if (!run) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 10).join('\n')); process.exit(1); }
Promise.resolve(run()).catch(e => { console.error(e.message); process.exit(1); });
