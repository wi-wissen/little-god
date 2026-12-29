// Lays the chapters of the special issue into pages. Runs in the browser, before printing (scripts/site/extras.mjs, e2e/issue.spec.js); works on the document that issue.js wrote.
//   A page is a box of three columns with a fixed height. Pieces go in one after the other until one does not fit. Every chapter is tried with taller and lower pictures;
//   the choice is made for the whole issue, so that large openings begin on the left, no page stays empty (pages of pictures step in) and the number of pages can be divided by four.
//   What stays free between the pieces, at the foot of a page or above a table, is filled with pictures one, two or three columns wide: the sizes that leave the least empty. They come from the stock at the end
//   of the document and always belong to the chapter; where there are few of them, they become larger. blank() tells how much of every page is empty in the end; more than a seventh is a mistake.

/** @returns {{ pages: number, at: Record<string, number>, spare: number[], chapters: Record<string, string> }} number of pages, page of every address, pages that stayed empty, how every chapter was laid */
export function settle() {
  const $$ = (q, at = document) => [...at.querySelectorAll(q)], make = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
  const MM = 96 / 25.4, HEIGHT = 259 * MM, title = (el) => el?.matches('h2, h3, .lead');
  for (const i of $$('.screen img, .plan img')) if (i.dataset.w) i.style.aspectRatio = `${i.dataset.w} / ${i.dataset.h}`; // nothing is cut off these
  for (const i of $$('img[data-pic]')) i.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  // a small table stays in its column, the others go over all of them
  for (const d of $$('.flow .data')) { const n = $$('thead th', d).length; d.classList.toggle('over', n > 3 || (n === 3 && d.matches('.words'))); }
  // the two ways through a land differ without colour as well: a frame and black
  for (const h of $$('.walk > h2[data-way]')) for (let x = h; x && (x === h || !x.matches('h2')); x = x.nextElementSibling) x.classList.add('way-of', h.dataset.way);

  // a page behind every word of a long list would only be in the way
  for (const x of $$('.flow p, .flow li')) { const at = $$('.at', x); if (at.length > 3) for (const y of at) { y.previousSibling?.nodeType === 3 && (y.previousSibling.data = y.previousSibling.data.trimEnd()); y.remove(); } }

  /** The parts of a chapter; none is larger than a paragraph, a step or a box */
  function pieces(flow) {
    const out = [], tips = [], add = (el) => {
      if (el.matches('.beside')) { for (const x of [...el.firstElementChild.children, ...[...el.children].slice(1)]) add(x); }
      else if (el.matches('.things, .halves')) for (const x of [...el.children]) add(x);
      else if (el.matches('.az')) for (const x of [el.querySelector('h2'), ...el.lastElementChild.children]) { x.classList.add('az'); out.push(x); }
      else if (el.matches('.thing')) { const ps = $$('p:not(.verdict-line):not(.small-print)', el).slice(1); out.push(el); for (const p of ps) { p.classList.add('thing-more'); out.push(p); } }
      else if (el.matches('.todo')) [...el.children].forEach((li, n) => { const ol = el.cloneNode(false); ol.style.counterReset = `s ${n}`; ol.append(li); out.push(ol); });
      else if (el.matches('ul:not(.signs)') && el.children.length > 3) for (const li of [...el.children]) { const ul = el.cloneNode(false); ul.classList.add('part'); ul.append(li); out.push(ul); }
      else if (el.matches('.paths')) for (const x of [...el.children]) { const d = el.cloneNode(false); d.append(x); out.push(d); }
      else if (!el.matches('.letters')) out.push(el);
    };
    // the advice of a land goes into boxes, wherever a page has room for one
    const advice = flow.querySelector('h2[data-tips]');
    if (advice) { for (const li of [...advice.nextElementSibling.children]) tips.push(make(`<aside class="note tip loose"><p class="box-h">${flow.dataset.tip}</p><p>${li.innerHTML}</p></aside>`)); tips[0].id = advice.id; advice.nextElementSibling.remove(); advice.remove(); }
    for (const el of [...flow.children]) add(el);
    // a heading goes over all columns when what it names does
    out.forEach((el, i) => { if (el.matches('.data.over, .map, .strip')) for (let k = i - 1; title(out[k]); k--) out[k].classList.add('over'); });
    // a side quest with both ways to solve it stays on one page
    let quest = ''; for (const el of out) { if (el.matches('h2, h3')) quest = el.id.includes('--quest-') ? el.id : ''; if (quest) { el.dataset.keep = quest; if (el.matches('.paths') && el.querySelector('.evil')) quest = ''; } }
    return [...out, ...tips];
  }
  const full = (box) => box.scrollWidth > box.clientWidth + 2 || box.scrollHeight > box.clientHeight + 2, torn = (box) => $$('.todo', box).filter((x) => x.getClientRects().length > 1);

  /** Below a table the columns can be too low for a box or a step: it would go on in the next one */
  const broken = (el) => [el, ...$$('.paths section, .note', el)].some((x) => x.matches('.paths section, .note, .todo') && x.getClientRects().length > 1);

  /** A step that would go on in the next column moves there with its heading, or its picture becomes lower */
  function mend(el) {
    if (!el.matches('.todo') || el.getClientRects().length < 2) return;
    let head = el; while (title(head.previousElementSibling)) head = head.previousElementSibling;
    if (head !== el && head.previousElementSibling && !head.matches('.over')) { head.style.breakBefore = 'column'; if (el.getClientRects().length < 2) return; head.style.breakBefore = ''; }
    if (el.querySelector('img')) for (const k of [0.9, 0.8, 0.7, 0.6]) { el.style.setProperty('--k', String(k)); if (el.getClientRects().length < 2) return; }
  }
  /** Where the content of a box ends, for every column below the last thing that goes over all of them: [column, bottom][] */
  function ends(box) {
    const at = box.getBoundingClientRect(), over = [...box.children].filter((x) => getComputedStyle(x).columnSpan === 'all').at(-1), from = over ? over.getBoundingClientRect().bottom : at.top;
    const all = $$('p, li, img, figcaption, table, aside, section, dd, h2, h3', box).flatMap((x) => [...x.getClientRects()]).filter((r) => r.height && r.top >= from - 2), column = (r) => Math.round((r.left - at.left) / (62 * MM));
    return { at, from, column, list: [0, 1, 2].map((c) => Math.max(from, ...all.filter((r) => column(r) === c).map((r) => r.bottom))) };
  }

  /** One chapter with pictures of the height k; tight: lines a little closer. @returns {{ sheets: Element[], boxes: Element[], last: number, pages: number }} last: how full the last page is, 0 … 1 */
  function lay(flow, { k, tight }) {
    const id = flow.dataset.of, boxes = [], sheets = [], own = [id, `${id}-2`].map((x) => document.getElementById(x)?.querySelector('.fill')).filter(Boolean), queue = [...flow.children].map((x) => x.cloneNode(true)), loose = queue.filter((x) => x.matches('.loose'));
    queue.splice(queue.length - loose.length); const secret = queue.findIndex((x) => x.matches('.spoiler')), end = secret < 0 ? [] : queue.splice(secret, 1); /* how it ends stands at the very end */ const kind = `cols${flow.className.replace('flow', '')}${tight ? ' tight' : ''}`;
    const next = () => {
      const old = own.shift();
      if (old) { old.replaceChildren(); old.className = `fill ${kind}`; const foot = old.closest('.page').querySelector('footer').getBoundingClientRect().top; old.style.height = `${foot - old.getBoundingClientRect().top - 22}px`; old.style.setProperty('--k', String(k)); boxes.push(old); return old; }
      const sheet = make(`<div class="sheet"><section class="page running"><div class="${kind}" style="height:${HEIGHT}px;--k:${k}"></div><footer><b></b><span>${flow.dataset.name}</span></footer></section></div>`);
      flow.before(sheet); sheets.push(sheet); boxes.push(sheet.querySelector('.cols')); return boxes.at(-1);
    };
    const back = (el) => { el.style.removeProperty('--k'); el.style.breakBefore = ''; queue.unshift(el); el.remove(); };
    const close = (box) => { if (box.matches('.fill')) return; while (loose.length) { const tip = loose[0]; box.append(tip); if (full(box)) { tip.remove(); break; } loose.shift(); if (ends(box).list[2] > ends(box).from + 5) break; } };
    let box = next();
    while (queue.length) {
      const el = queue.shift(); box.append(el); mend(el); if (!full(box) && (box.children.length === 1 || !broken(el))) continue;
      if (el.matches('.data')) { // a long table goes on, row by row
        const rest = el.cloneNode(true), body = el.querySelector('tbody'), more = rest.querySelector('tbody'); more.replaceChildren();
        while (body.rows.length && full(box)) more.prepend(body.lastElementChild);
        if (body.rows.length > 3 && more.rows.length > 2) { rest.removeAttribute('id'); queue.unshift(rest); box = next(); continue; }
        body.append(...more.children);
      }
      if (box.children.length === 1) throw new Error(`${id}: larger than a page: ${el.textContent.slice(0, 60)}`);
      back(el);
      const keep = el.dataset.keep; if (keep && box.firstElementChild.dataset.keep !== keep) while (box.lastElementChild?.dataset.keep === keep) back(box.lastElementChild);
      while (title(box.lastElementChild)) back(box.lastElementChild); // no heading without its text
      close(box); box = next();
    }
    for (const tip of [...loose.splice(0), ...end]) { box.append(tip); if (full(box)) { tip.remove(); box = next(); box.append(tip); } }
    const e = ends(box), used = [...box.children].some((x) => getComputedStyle(x).columnSpan === 'all') ? (e.from - e.at.top) / box.clientHeight + e.list.reduce((s, b) => s + b - e.from, 0) / 3 / box.clientHeight : e.list.reduce((s, b) => s + b - e.from, 0) / 3 / box.clientHeight;
    const open = boxes.slice(0, -1).reduce((n, b) => n + holes(b), 0) / 3 / 259; // pages of empty columns before the last one
    const bare = boxes.filter((b) => sum(free(b).map((f) => tile(f.gaps, 0).empty)) > (0.13 * 3 * b.clientHeight) / MM).length; // pages that pictures cannot fill either
    return { sheets, boxes, last: Math.min(1, used), open, bare, pages: sheets.length + (document.getElementById(id)?.matches('.opener') ? 2 : 0) };
  }

  /** The pictures of a column grow until nothing is left below it */
  function stretch(box) {
    const whole = torn(box).length;
    for (let c = 0; c < 3; c++) {
      const e = ends(box), gap = e.at.bottom - e.list[c] - 6; if (gap < 8 || e.list[c] <= e.from) continue;
      const pics = $$('.cut, .shot:not(.screen) > img, .paths img', box).filter((x) => { const r = x.getBoundingClientRect(); return r.top >= e.from - 2 && e.column(r) === c; }); if (!pics.length) continue;
      for (const x of pics) { const tall = x.getBoundingClientRect().height, to = tall + Math.min(gap / pics.length, tall * 0.5), was = $$('img', x).concat(x.matches('img') ? [x] : []); for (const i of was) { i.style.aspectRatio = 'auto'; i.style.height = `${to}px`; } if (full(box) || torn(box).length > whole) for (const i of was) { i.style.aspectRatio = ''; i.style.height = ''; } }
    }
  }
  const spares = $$('.filler'); for (const f of spares) f.remove();
  /** Pictures between the columns and the foot, mm: gap above one, room for its words by columns, least height, and width : height it may have by columns [least, most] */
  const ABOVE = 5, SAYS = [0, 10, 7, 7], LEAST = 27, SHAPE = [null, [0.6, 2], [0.95, 3], [1.3, 3.6]], WIDE = (n) => 62 * n - 6, PARTS = [[[0, 1, 2]], [[0, 1], [2]], [[0], [1, 2]], [[0], [1], [2]]];
  /** Free height of every column below the last piece in it, mm: at the foot of the page, and above every heading or table that goes over all columns. @returns {{ to: number, gaps: number[] }[]} to: lower edge, px */
  function free(box) {
    const at = box.getBoundingClientRect(), out = []; let from = at.top, some = false;
    const close = (to, foot) => { if (some || foot) { const list = [0, 1, 2].map((c) => Math.max(from, ...all.filter((r) => r.top >= from - 2 && r.bottom <= to + 2 && Math.round((r.left - at.left) / (62 * MM)) === c).map((r) => r.bottom))); out.push({ to: foot ? to : to - 3 * MM, gaps: list.map((b) => Math.max(0, (to - b) / MM - (foot ? 0 : 3))) }); } some = false; };
    const all = $$('p, li, img, figcaption, table, aside, section, dd, h2, h3', box).flatMap((x) => [...x.getClientRects()]).filter((r) => r.height);
    for (const x of box.children) if (getComputedStyle(x).columnSpan === 'all') { const r = x.getBoundingClientRect(); close(r.top, false); from = r.bottom; } else some = true;
    close(at.bottom, true); return out;
  }
  const foot = (box) => free(box).at(-1).gaps, holes = (box) => sum(free(box).flatMap((f) => f.gaps));
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  /** One picture for so many columns and so much height, or several on top of each other: { c, n: first column and how many, up: lower edge above the foot, h: height, mm }[] */
  function stack(c, n, h, up, turn) {
    const [least, most] = SHAPE[n], tall = h - ABOVE - SAYS[n];
    if (tall < LEAST || WIDE(n) / tall > most) return [];
    if (WIDE(n) / tall >= least) return [{ c, n, up, h }];
    const rows = Math.max(2, Math.ceil(h / (WIDE(n) / least + ABOVE + SAYS[n]))), each = h / rows, out = [];
    for (let r = 0; r < rows; r++) {
      const low = up + r * each;
      // every other row of a whole page is divided: a wide one and an upright one
      if (n === 3 && (r + turn) % 2) out.push(...stack(turn % 2 ? 0 : 1, 2, each, low, turn), ...stack(turn % 2 ? 2 : 0, 1, each, low, turn)); else out.push(...stack(c, n, each, low, turn));
    }
    return out;
  }
  /** The best way to fill free columns with pictures. @param {number[]} gaps mm @param {number} turn neighbouring pages differ @returns {{ cost: number, tiles: any[], empty: number }} empty: mm of column without a picture; cost: that and a little for every picture */
  function tile(gaps, turn, each = 16) {
    let best = { cost: sum(gaps), tiles: [], empty: sum(gaps) };
    for (const part of PARTS) {
      // a wide picture is as high as the lowest of its columns; what a column has above it takes one of its own
      const tiles = part.flatMap((g) => { const low = Math.min(...g.map((c) => gaps[c])), wide = stack(g[0], g.length, low, 0, turn); return g.length > 1 && wide.length ? [...wide, ...g.flatMap((c) => stack(c, 1, gaps[c] - low, low, turn))] : wide; });
      const empty = sum(gaps) - sum(tiles.map((t) => t.n * t.h)), cost = empty + tiles.length * each;
      if (cost < best.cost) best = { cost, tiles, empty };
    }
    return best;
  }
  const mine = (f, id) => f.dataset.for.split(' ').includes(id);
  /** The next picture of the chapter for this shape: only what its text talks about, and an upright place first for those that bear it */
  function pick(left, id, ratio) {
    const all = left.filter((f) => mine(f, id)), best = (ratio < 1.05 && all.find((f) => f.dataset.tall)) || all[0];
    return best ? left.splice(left.indexOf(best), 1)[0].cloneNode(true) : null;
  }
  /** Pictures into what is free of a page */
  function fill(box, left, id, turn, each) {
    const page = box.closest('.page'), at = page.getBoundingClientRect(), b = box.getBoundingClientRect();
    for (const { to, gaps } of free(box)) for (const t of tile(gaps, turn, each).tiles) {
      const f = pick(left, id, WIDE(t.n) / (t.h - ABOVE - SAYS[t.n])); if (!f) continue;
      f.classList.add(`n${t.n}`); Object.assign(f.style, { left: `${(b.left - at.left) / MM + 62 * t.c}mm`, width: `${WIDE(t.n)}mm`, top: `${(to - at.top) / MM - t.up - t.h + ABOVE}mm` }); page.append(f);
      f.querySelector('img').style.height = `${t.h - ABOVE - f.querySelector('figcaption').getBoundingClientRect().height / MM - 1.5}mm`;
    }
  }
  /** A page is ready for pictures: the end of a chapter gets columns of the same height where that is better, otherwise its own pictures grow a little */
  function finish(box, turn, last) {
    const low = () => { const b = box.getBoundingClientRect().bottom; return full(box) || $$('p, li, td', box).some((x) => x.getBoundingClientRect().bottom > b + 2); }, plain = tile(foot(box), turn).cost;
    if (last) { box.classList.add('end'); if (low() || tile(foot(box), turn).cost > plain) box.classList.remove('end'); }
    if (!box.classList.contains('end')) stretch(box);
  }
  /** The pages of a chapter get its pictures: the fewer there are, the larger they become */
  function illustrate(boxes, left, id, turn) {
    const have = left.filter((f) => mine(f, id)).length, need = (each) => boxes.reduce((n, b, i) => n + sum(free(b).map((f) => tile(f.gaps, turn + i, each).tiles.length)), 0);
    const each = [16, 24, 36, 50, 70, 100, 140].find((n) => need(n) <= have) ?? 200; boxes.forEach((b, i) => fill(b, left, id, turn + i, each));
    // what is left over goes where nothing has come yet, the emptiest page first
    const bare = boxes.map((b, i) => ({ b, i, empty: holes(b) })).filter(({ b }) => !b.closest('.page').querySelector('.filler')).sort((x, y) => y.empty - x.empty); for (const { b, i } of bare) fill(b, left, id, turn + i, 16);
  }

  const number = () => { const at = {}; $$('.sheet').forEach((s, i) => { s.classList.remove('left', 'right'); s.classList.add(i % 2 ? 'left' : 'right'); for (const x of $$('[id]', s)) at[x.id] = i + 1; const n = s.querySelector('footer b'); if (n) n.textContent = String(i + 1); }); return at; };
  const write = (at) => { for (const s of $$('[data-page]')) { const n = at[s.dataset.page]; if (!n) throw new Error(`no page for ${s.dataset.page}`); s.textContent = String(n); } };
  const flows = $$('.flow'); for (const f of flows) f.replaceChildren(...pieces(f)); for (const s of $$('[data-page]')) s.textContent = '00';
  const large = (flow) => document.getElementById(flow.dataset.of).matches('.opener'), spare = () => make('<div class="sheet spare"></div>');

  /** The cheapest way through all chapters. State: number of the next page, modulo 4 */
  function choose() {
    const kinds = [1, 1.1, 1.2, 1.3, 0.9, 0.8, 0.7, 0.6].flatMap((k) => [{ k, tight: false }, { k, tight: true }]);
    let ways = new Map([[0, { cost: 0, plan: [] }]]); // the first chapter begins on page 4
    const better = (map, key, way) => { if (!map.has(key) || map.get(key).cost > way.cost) map.set(key, way); };
    /** Pages without a chapter are the last resort */
    const pad = (from, ok) => { const to = new Map(); for (const [at, way] of from) for (let n = 0; n < 4; n++) if (ok((at + n) % 4)) better(to, (at + n) % 4, { cost: way.cost + n * 5, plan: way.plan, pad: n }); return to; };
    for (const flow of flows) {
      const tried = new Map();
      for (const kind of kinds) { const it = lay(flow, kind); for (const s of it.sheets) s.remove(); const cost = (it.last < 0.12 ? 1.6 : it.last < 0.3 ? 0.4 : 0) + it.open * 1.5 + it.bare * 1.5 + (kind.k - 1) ** 2 * 6 + (kind.tight ? 0.1 : 0); better(tried, it.pages, { cost, kind, last: it.last }); }
      const to = new Map();
      for (const [at, way] of large(flow) ? pad(ways, (x) => x % 2 === 0) : ways) for (const [pages, it] of tried) better(to, (at + pages) % 4, { cost: way.cost + it.cost, plan: [...way.plan, { ...it, pad: way.pad ?? 0 }] });
      ways = to;
    }
    const end = pad(ways, (x) => x === 0).get(0); return { plan: end.plan, pad: end.pad }; // the back is the fourth page of a sheet
  }
  function round() {
    const { plan, pad } = choose(), left = [...spares], added = []; let turn = 0;
    /** A page that nothing would stand on shows pictures only */
    const show = (s, id) => { const page = make('<section class="page running gallery"><div class="cols"></div><footer><b></b><span></span></footer></section>'), box = page.firstElementChild; box.style.height = `${HEIGHT}px`; s.classList.remove('spare'); s.append(page); number(); illustrate([box], left, id, turn++); };
    flows.forEach((flow, i) => {
      const p = plan[i], first = large(flow) ? document.getElementById(flow.dataset.of).parentElement : flow; for (let n = 0; n < p.pad; n++) { const s = spare(); first.before(s); show(s, flow.dataset.of); added.push(s); }
      const it = lay(flow, p.kind); number(); /* left and right pages have their margins on other sides */ it.boxes.forEach((b, n) => finish(b, turn + n, n === it.boxes.length - 1)); illustrate(it.boxes, left, flow.dataset.of, turn); turn += it.boxes.length; added.push(...it.sheets); flow.dataset.how = `${it.pages} pages, pictures ${p.kind.k}${p.kind.tight ? ', tight' : ''}, last ${it.last.toFixed(2)}`;
    });
    for (let n = 0; n < pad; n++) { const s = spare(); document.getElementById('back').parentElement.before(s); show(s, flows.at(-1).dataset.of); added.push(s); }
    return added;
  }
  // the numbers of the pages stand in the text, so everything is laid twice
  const added = round(); write(number()); for (const s of [...added, ...$$('.page > .filler')]) s.remove(); round();
  const at = number(); write(at); const chapters = Object.fromEntries(flows.map((f) => [f.dataset.of, f.dataset.how])); for (const f of flows) f.remove();
  return { pages: $$('.sheet').length, at, spare: $$('.sheet').flatMap((s, i) => (s.matches('.spare') ? [i + 1] : [])), chapters };
}

/** How much of every page stays empty, 0 … 1: in three strips of the text area everything between two pieces that is higher than 12 mm. @returns {{ page: number, empty: number }[]} */
export function blank() {
  const MM = 96 / 25.4;
  return [...document.querySelectorAll('.sheet')].flatMap((sheet, i) => {
    const page = sheet.querySelector('.page'), foot = page?.querySelector('footer')?.getBoundingClientRect().top; if (!foot) return [];
    const at = page.getBoundingClientRect(), left = page.querySelector('.cols, .fill')?.getBoundingClientRect().left ?? at.left + 15 * MM, top = at.top + 15 * MM, end = foot - 22;
    const rects = [...page.querySelectorAll('p, li, img, svg, figcaption, table, dt, dd, h1, h2, h3, section, aside, i')].flatMap((x) => [...x.getClientRects()]).filter((r) => r.height > 2).sort((a, b) => a.top - b.top);
    let empty = 0;
    for (const c of [0, 1, 2]) {
      const x = left + (62 * c + 28) * MM; let y = top;
      for (const r of rects) if (r.left <= x + 20 * MM && r.right >= x - 20 * MM) { if (r.top - y > 12 * MM) empty += r.top - y; y = Math.max(y, r.bottom); }
      if (end - y > 12 * MM) empty += end - y;
    }
    return [{ page: i + 1, empty: Math.round((empty / (end - top) / 3) * 1000) / 1000 }];
  });
}

/** What runs off a page. Empty: everything stands where it belongs */
export function lost() {
  return [...document.querySelectorAll('.page')].flatMap((s) => {
    const e = s.getBoundingClientRect(), foot = s.querySelector('footer')?.getBoundingClientRect().top ?? e.bottom;
    return [...s.querySelectorAll('p, li, h1, h2, h3, dd, td, figcaption')].filter((x) => !x.matches('.edition') && [...x.getClientRects()].some((r) => r.right > e.right + 1 || r.bottom > foot + 1)).map((x) => `${s.id || s.querySelector('footer')?.textContent}: ${x.textContent.slice(0, 40)}`);
  });
}
