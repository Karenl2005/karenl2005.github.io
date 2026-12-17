// Turns the files in content/ into the finished website in _site/.
// You shouldn't need to change this file to edit your words, photos or resume.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const problems = [];
const read = f => {
  try { return yaml.load(fs.readFileSync(f, 'utf8')) || {}; }
  catch (e) { problems.push(`${f} has a formatting mistake near line ${(e.mark?.line ?? 0) + 1}: ${e.reason || e.message}`); return {}; }
};
const list = x => Array.isArray(x) ? x.filter(v => v !== null && v !== undefined && v !== '') : x ? [x] : [];
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// **bold** is the only formatting in the text boxes
const t = x => esc(x).trim().replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const paras = (x, cls = '') => String(x ?? '').trim().split(/\n\s*\n/).filter(Boolean).map(p => `<p${cls}>${t(p.replace(/\s*\n\s*/g, ' '))}</p>`).join('');
const url = x => { const u = String(x ?? '').trim(); return /^(https?:|mailto:|#)/i.test(u) ? esc(u) : /^[a-z]+:/i.test(u) ? '#' : esc(u.replace(/^\/+/, '')); };
const media = (x, where) => {
  const f = String(x ?? '').replace(/^\/+/, '');
  if (!f) { problems.push(`${where}: no file is chosen`); return ''; }
  if (!fs.existsSync(path.join('media', f))) problems.push(`${where}: can't find media/${f}. Check the file name, including capitals.`);
  return esc(f);
};
const on = (x, c) => x.highlight ? ` class="${c}"` : '';
const n = x => Number.isFinite(Number(x)) ? Number(x) : 0;

const icons = Object.fromEntries(fs.readdirSync('design/icons').filter(f => f.endsWith('.svg')).map(f => [f.slice(0, -4), fs.readFileSync(`design/icons/${f}`, 'utf8')]));
const icon = (name, where, prefix = '') => {
  name = name || 'planner';
  if (!icons[name]) { problems.push(`${where}: there's no icon called "${name}"`); return ''; }
  return prefix ? icons[name].replace(/(id="|url\(#)(?!st)/g, `$1${prefix}-`) : icons[name];
};

const visuals = {
  before_after: v => `<div class="shift"><div><small>${t(v.before_label)}</small><p>${t(v.before)}</p></div><div class="now"><small>${t(v.after_label)}</small><p>${t(v.after)}</p></div></div>`,
  cards: v => `<div class="log">${list(v.items).map(x => `<div${on(x, 'now')}>${x.label ? `<small>${t(x.label)}</small>` : ''}<p>${t(x.title)}</p>${x.note ? `<span>${t(x.note)}</span>` : ''}</div>`).join('')}</div>`,
  columns: v => `<div class="duo2">${list(v.columns).map(c => `<div><h3>${t(c.title)}</h3><ul>${list(c.points).map(p => `<li>${t(p)}</li>`).join('')}</ul></div>`).join('')}</div>`,
  bars: v => {
    const max = n(v.maximum) || Math.max(1, ...list(v.items).map(x => Math.max(n(x.value), n(x.goal)))), goal = list(v.items).some(x => n(x.goal)), pc = x => +(Math.min(100, n(x) / max * 100)).toFixed(2);
    const scale = v.compact ? 4 : goal ? 100 : 70, at = x => +(pc(x) / 100 * scale).toFixed(3);
    return `<figure class="bars${v.compact ? ' four' : goal ? ' pc goal' : ''}">${v.title ? `<figcaption>${t(v.title)}</figcaption>` : ''}${list(v.items).map(x => `<div${on(x, 'hl')}><span>${t(x.label)}</span><b>${t(x.shown || x.value)}</b><i style="--v:${at(x.value)}${goal ? `;--g:${at(x.goal)}` : ''}${n(x.line) ? `;--m:${at(x.line)}` : ''}">${n(x.line) ? '<u></u>' : ''}</i></div>`).join('')}${v.note ? `<small>${t(v.note)}</small>` : ''}</figure>`;
  },
  dots: v => `<div class="dots">${list(v.items).map(x => { const c = Math.max(0, Math.min(10, Math.round(n(x.count)))); return `<div><p class="dd" data-n="${c}"></p><p><b>${c} in 10</b> ${t(x.text)}</p></div>`; }).join('')}</div>`,
  table: v => `<div class="tb"><table class="stack"><thead><tr>${list(v.headings).map(h => `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${list(v.rows).map(r => `<tr${on(r, 'us')}>${list(v.headings).map((_, i) => `<td>${t((r.cells || [])[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  phones: (v, w) => `<figure class="phones">${list(v.items).map(x => `<img src="${media(x.image, w)}" alt="${esc(x.description)}">`).join('')}</figure>`,
  pictures: (v, w) => `<div class="offers">${list(v.items).map(x => `<figure><img src="${media(x.image, w)}" alt="${esc(x.description)}"><figcaption>${x.title ? `<b>${t(x.title)}</b>` : ''}${t(x.caption)}</figcaption></figure>`).join('')}</div>${v.note ? `<p class="cap">${t(v.note)}</p>` : ''}`,
  features: (v, w) => `<div class="stage">${list(v.items).map((x, i) => `<figure${i ? ' hidden' : ''}><div><img src="${media(x.image, w)}" alt=""></div><figcaption>${t(x.description)}</figcaption></figure>`).join('')}</div>`,
  prototype: v => `<figure class="proto"><div class="ph"><iframe src="${url(v.link)}" title="${esc(v.description || 'Clickable prototype')}" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms"></iframe></div><figcaption>${t(v.caption)} <a href="${url(v.link)}" target="_blank" rel="noopener">Open it full screen</a></figcaption></figure>`,
  steps: v => `<div class="flow v">${list(v.items).map(x => `<span>${t(x)}</span>`).join('')}</div>`,
  timeline: v => `<div class="day">${list(v.items).map(x => `<div${on(x, 'hit')}><small>${t(x.time)}</small><p>${t(x.text)}</p></div>`).join('')}</div>`,
  five_whys: v => `<div class="why">${list(v.items).map((x, i, a) => `${x.question ? `<small>${t(x.question)}</small>` : ''}<p${i === a.length - 1 ? ' class="now"' : ''}>${t(x.answer)}</p>`).join('')}</div>`,
  ideas: v => `<div class="ideas">${list(v.items).map(x => `<span${on(x, 'me')}>${t(x.text)}${x.note ? `<em>${t(x.note)}</em>` : ''}</span>`).join('')}${v.footer ? `<p>${t(v.footer)}</p>` : ''}</div>`,
  overlap: v => `<div class="venn"><span>${t(v.left)}</span><span>${t(v.right)}</span><b>${t(v.middle)}</b></div>`,
  grid: v => `<div class="bingo">${list(v.items).map(x => `<span${on(x, 'on')}>${t(x.text)}</span>`).join('')}</div>`,
  numbers: v => `<div class="nums">${list(v.items).map(x => `<div><b>${t(x.number)}</b><span>${t(x.text)}</span></div>`).join('')}</div>`
};

const home = read('content/home.yml'), about = read('content/about.yml'), play = read('content/playground.yml'), set = read('content/settings.yml');
const projects = fs.readdirSync('content/projects').filter(f => /\.ya?ml$/.test(f)).map(f => ({ id: f.replace(/\.ya?ml$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), file: `content/projects/${f}`, ...read(`content/projects/${f}`) }))
  .filter(p => p.show !== false && p.title).sort((a, b) => (n(a.order) || 99) - (n(b.order) || 99) || a.id.localeCompare(b.id));

const cover = p => {
  const c = p.cover || {}, w = `${p.file}, cover`, pics = list(c.images).slice(0, 2), bars = list(c.bars), labels = list(c.labels), g = c.growth || {};
  const wide = f => { const b = fs.existsSync('media' + f) && fs.readFileSync('media' + f); return b && b.toString('latin1', 12, 16) === 'VP8X' ? b.readUIntLE(24, 3) > b.readUIntLE(27, 3) : b && b.toString('latin1', 12, 16) === 'VP8 ' ? (b.readUInt16LE(26) & 16383) > (b.readUInt16LE(28) & 16383) : b && b.toString('latin1', 12, 16) === 'VP8L' ? (b.readUInt32LE(21) & 16383) > ((b.readUInt32LE(21) >> 14) & 16383) : false; };
  const art = c.picture ? `<img class="full" src="${media(c.picture, w)}" alt="">` : pics.length ? `<span class="${wide(String(pics[0])) ? 'flat' : 'tall'}">${pics.map(f => `<img src="${media(f, w)}" alt="">`).join('')}</span>`
    : bars.length ? `<span class="mini">${bars.map(x => `<span${on(x, 'hl')}>${t(x.label)}<i style="width:${Math.min(100, n(x.value) / Math.max(...bars.map(y => n(y.value)), 1) * 100).toFixed(1)}%"></i></span>`).join('')}</span>`
    : labels.length ? `<span class="slips">${labels.slice(0, 3).map(x => `<span>${t(x)}</span>`).join('')}</span>`
    : g.after ? `<span class="grow"><span><b>${t(g.before)}</b></span><span><b>${t(g.after)}</b>${t(g.label)}</span></span>` : '';
  return `<span class="cover c-${esc(c.color || 'teal')}${art ? '' : ' solo'}" aria-hidden="true">${art || `<span class="ic i-${esc(p.icon || 'planner')}">${icon(p.icon, p.file)}</span>`}</span>`;
};
const lead = projects.some(p => p.featured) ? projects.filter(p => p.featured) : projects.slice(0, 3), rest = projects.filter(p => !lead.includes(p));
const cards = [...lead, ...rest].map(p => `<div${rest.includes(p) ? ' class="mr" hidden' : ''}><a class="card" href="#${p.id}">${cover(p)}<span class="tx"><b class="co">${t(p.organization)}</b><h3>${t(p.title)}</h3><span class="who">${t(p.role)}${p.status ? `, ${t(p.status).toLowerCase()}` : ''}</span></span></a></div>`).join('');

const cases = projects.map((p, i) => {
  const o = p.overview || {}, next = projects[(i + 1) % projects.length], sheets = list(p.sheets), tabs = ['Overview', ...sheets.map(s => s.tab)];
  const fact = (k, v) => v ? `<dt>${k}</dt><dd>${t(v)}</dd>` : '';
  const body = `<div class="bd ov" role="tabpanel" id="b-${p.id}-0" aria-labelledby="t-${p.id}-0"><div class="lf"><h2 tabindex="-1">${t(o.summary)}</h2><dl>${fact('Role', p.role)}${fact('Team', o.team)}${fact('When', o.when)}${fact('Skills', o.skills)}</dl>${o.link ? `<a class="btn" href="${url(o.link)}" target="_blank" rel="noopener">${t(o.link_text || 'See it')}</a>` : ''}${list(o.links).length ? `<p class="links">${list(o.links).map(l => `<a href="${url(l.link)}" target="_blank" rel="noopener">${t(l.text)}</a>`).join('')}</p>` : ''}</div><div class="rt three"><div><h3>The problem</h3><p>${t(o.problem)}</p></div><div><h3>What I did</h3><p>${t(o.what_i_did)}</p></div><div class="res"><h3>Result</h3><p>${t(o.result)}</p></div></div></div>` +
    sheets.map((s, j) => `<div class="bd${list(s.visual).some(v => v._block === 'features') ? ' feat' : ''}" role="tabpanel" id="b-${p.id}-${j + 1}" aria-labelledby="t-${p.id}-${j + 1}" hidden><div class="lf"><h2 tabindex="-1">${t(s.title)}</h2>${paras(s.text)}${list(s.visual).filter(v => v._block === 'features').map(v => `<div class="pick">${list(v.items).map((x, i) => `<div${i ? '' : ' class="on"'}><button type="button" aria-expanded="${!i}">${t(x.title)}</button><div><p>${t(x.what)}</p>${x.why ? `<p><b>Why we built it:</b> ${t(x.why)}</p>` : ''}<img src="${media(x.image, p.file)}" alt="${esc(x.description)}"></div></div>`).join('')}</div>`).join('')}</div><div class="rt">${list(s.visual).map(v => {
      const w = `${p.file}, sheet "${s.tab}"`; if (!visuals[v._block]) { problems.push(`${w}: unknown visual "${v._block}"`); return ''; } return visuals[v._block](v, w);
    }).join('')}</div></div>`).join('');
  return `<article class="cs" data-id="${p.id}" data-name="${esc(p.short_name || p.organization)}" data-go="${next.id}" data-next="${esc(next.short_name || next.organization)}" hidden><div class="w"><div class="top"><span class="ic i-${esc(p.icon || 'planner')}">${icon(p.icon, p.file, 'p')}</span><div><h1 tabindex="-1">${t(p.title)}</h1><p>${t(p.organization)}, ${t(p.role)}</p></div><button class="all" type="button">Show on one page</button></div><div class="tabs" role="tablist" aria-label="Case study sections">${tabs.map((l, j) => `<button type="button" role="tab" id="t-${p.id}-${j}" aria-controls="b-${p.id}-${j}" aria-selected="${j === 0}">${t(l)}</button>`).join('')}</div><div class="stk"><div class="sheet">${body}<div class="ft"><button class="bk" type="button">Back</button><a class="fw" href="#${next.id}">Next</a></div></div></div></div></article>`;
}).join('');

const base = /^https?:\/\//.test(set.web_address || '') ? set.web_address.replace(/\/+$/, '') : '';
const resume = media(set.resume, 'content/settings.yml, resume');
const pp = play.project || {}, note = about.note || {};
const parts = {
  head: `<title>${esc(set.site_title)}</title>
<meta name="description" content="${esc(set.site_description)}">
<meta property="og:title" content="${esc(set.site_title)}"><meta property="og:description" content="${esc(set.site_description)}"><meta property="og:type" content="website">${base ? `<meta property="og:url" content="${esc(base)}/"><meta property="og:image" content="${esc(base)}/design/preview.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${esc(base)}/">` : ''}
<link rel="icon" type="image/png" href="design/icon.png"><link rel="apple-touch-icon" href="design/icon.png">`,
  name: t(home.name), resume, work_heading: t(home.work_heading), more: rest.length ? `<button type="button" class="btn" id="more" aria-expanded="false" data-n="${rest.length}">See ${rest.length} more project${rest.length > 1 ? 's' : ''}</button>` : '', cards, cases,
  hero: `<section class="w hero" id="top"><div><p class="hand">${t(home.greeting)}</p><h1>${t(home.headline)}</h1>${paras(home.intro, ' class="l"')}<div class="go"><a class="btn y" href="#work">${t(home.button)}</a>${home.resume_button ? `<a class="btn o" href="${resume}" target="_blank" rel="noopener">${t(home.resume_button)}</a>` : ''}</div></div><div class="print"><img src="${media(home.photo, 'content/home.yml, photo')}" alt="${esc(home.photo_description)}"></div></section>`,
  about: `<div class="bio"><h2>${t(about.heading)}</h2>${paras(about.text)}</div><div class="snaps">${list(about.photos).slice(0, 3).map((x, i) => `<figure class="${'abc'[i]}"><img src="${media(x.image, 'content/about.yml, photos')}" alt="${esc(x.description)}"><figcaption>${t(x.caption)}</figcaption></figure>`).join('')}<div class="now2"><h3>${t(note.title)}</h3><ul>${list(note.items).map(x => `<li>${t(x)}</li>`).join('')}</ul></div></div>`,
  play: `<h1 tabindex="-1">${t(play.heading)}</h1><p>${t(play.text)}</p><div class="toy"><div class="scr"><img src="${media(pp.image, 'content/playground.yml, project')}" alt="${esc(pp.description)}"><img src="design/handheld.webp" alt=""></div><div class="in"><h2>${t(pp.title)}</h2><p>${t(pp.text)}</p>${pp.link ? `<a class="btn" href="${url(pp.link)}" target="_blank" rel="noopener">${t(pp.link_text)}</a>` : ''}</div></div>`,
  footer: `<div class="w"><div><h2>${t(set.footer_heading)}</h2>${set.footer_text ? `<p>${t(set.footer_text)}</p>` : ''}</div><ul><li><a href="mailto:${esc(set.email)}">${esc(set.email)}</a></li><li><a href="${url(set.linkedin)}">${esc(String(set.linkedin ?? '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></li></ul></div>`
};
if (!projects.length) problems.push('There are no projects to show in content/projects');
if (problems.length) {
  console.error('\nYour site was NOT updated. The last working version is still online.\nPlease fix:\n' + problems.map(p => ' - ' + p).join('\n') + '\n');
  if (process.env.GITHUB_ACTIONS) problems.forEach(p => console.error(`::error::${p}`));
  process.exit(1);
}
const html = fs.readFileSync('design/template.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k] ?? '');
fs.rmSync('_site', { recursive: true, force: true });
fs.cpSync('media', '_site', { recursive: true });
fs.cpSync('design/static', '_site/design', { recursive: true });
fs.writeFileSync('_site/index.html', html);
fs.writeFileSync('_site/.nojekyll', '');
console.log(`Built ${projects.length} projects into _site/`);
