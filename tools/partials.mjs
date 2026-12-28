// Writes the shared parts into every static page: header, footer, and the text
// versions of the flow and the modules (from the same data the islands use).
// Run from the repository root:  node tools/partials.mjs
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const header = read('app/partials/header.html').trim();
const footer = read('app/partials/footer.html').trim();
const flow = JSON.parse(read('app/src/data/flow.json'));
const modules = JSON.parse(read('app/src/data/modules.json'));

const sea = flow.modes.sea;
const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => sea[k]);
const flowText = `<ol class="flow-text">
${flow.stages.map((s) => `<li><h3>${s.title}</h3><p>${fill(s.change).replace('Bill of lading is', 'bill of lading is')} ${s.learn}</p><ul>${s.roles.map((id) => { const r = flow.roles[id]; return `<li><b>${fill(r.name)}.</b> ${fill(r.task)} Decision: ${fill(r.decision)} ${fill(r.depends)} Output: ${r.output.toLowerCase()}.</li>`; }).join('')}</ul></li>`).join('\n')}
</ol>`;
const moduleTable = `<div class="table-wrap"><table class="compare"><thead><tr><th scope="col">Module</th><th scope="col">Students learn to</th><th scope="col">Why it matters</th><th scope="col">What you can assess</th></tr></thead><tbody>
${modules.map((m) => `<tr id="module-${m.id}"><th scope="row">${m.name}</th><td><ul>${m.learn.map((l) => `<li>${l}</li>`).join('')}</ul></td><td>${m.benefit}</td><td>${m.assess}</td></tr>`).join('\n')}
</tbody></table></div>`;

const names = new Intl.DisplayNames('en', { type: 'region' });
const countries = [];
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
  const code = String.fromCharCode(a, b);
  const name = names.of(code);
  if (name !== code && !['AC', 'CP', 'CQ', 'DG', 'EA', 'EU', 'EZ', 'IC', 'QO', 'TA', 'UN', 'XA', 'XB', 'ZZ', 'AN', 'BU', 'CS', 'DD', 'DY', 'FX', 'HV', 'NH', 'RH', 'SU', 'TP', 'UK', 'VD', 'YD', 'YU', 'ZR', 'NT', 'PC', 'PZ', 'JT', 'MI', 'NQ', 'PU', 'WK', 'CT', 'FQ'].includes(code)) countries.push(name);
}
const countryOptions = [...new Set(countries)].sort((x, y) => x.localeCompare(y, 'en')).map((n) => `<option>${n}</option>`).join('');

const institutions = JSON.parse(read('app/src/data/logos.json'));
const logos = institutions.map((l) => `<li><span class="box"><span class="box-door" aria-hidden="true"></span><span class="box-logo"><img src="assets/media/logos/net-${l.id}.webp" alt="${l.name.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" width="${l.w}" height="${l.h}" loading="lazy"></span></span></li>`).join('\n');
const network = read('app/partials/network.html').trim().replace('{logos}', () => logos).replace('{count}', institutions.length);

const esc = (s) => s.replace(/&/g, '&amp;');
const companies = `<ul class="co-plain">
${JSON.parse(read('app/src/data/companies.json')).map((c) => `<li><b>${esc(c.name)}</b> ${c.sector}. ${c.does}</li>`).join('\n')}
</ul>`;
const blocks = { companies, family: read('app/partials/family.html').trim(), voices: read('app/partials/voices.html').trim(), news: read('app/partials/news.html').trim(), network, flow: flowText, modules: moduleTable, countries: countryOptions };
let changed = 0;
for (const file of fs.readdirSync('.').filter((f) => f.endsWith('.html'))) {
  const before = read(file);
  let html = before
    .replace(/<header class="site-header">[\s\S]*?<\/header>/, () => (file === 'index.html' ? header : header.replace(`href="${file}"`, `href="${file}" aria-current="page"`)))
    .replace(/<footer [\s\S]*?<\/footer>/, () => footer);
  for (const [name, body] of Object.entries(blocks)) {
    html = html.replace(new RegExp(`(<!-- partial:${name} -->)[\\s\\S]*?(<!-- /partial:${name} -->)`, 'g'), (_, a, b) => `${a}\n${body}\n${b}`);
  }
  if (html !== before) { fs.writeFileSync(file, html.replace(/\n/g, '\r\n')); changed++; }
}
console.log(`${changed} pages updated, ${countries.length} countries`);
