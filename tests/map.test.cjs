/* Test the actual browser JavaScript with a minimal DOM and fetch test double. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const metadata = html.match(/<script id="map-data" type="application\/json">(.*?)<\/script>/s)[1];
const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const config = JSON.parse(fs.readFileSync(path.join(root, 'data', 'locations.json'), 'utf8'));

class Element {
  constructor(tag = 'div', id = '') {
    this.tag = tag; this.id = id; this.children = []; this.attributes = {}; this.style = {};
    this.className = ''; this.textContent = ''; this.hidden = false; this.disabled = false;
    this.dataset = {}; this.events = {}; this.value = '';
    this.classList = { toggle: (cls, on) => {
      const classes = new Set((this.attributes.class || this.className || '').split(' ').filter(Boolean));
      if (on) classes.add(cls); else classes.delete(cls);
      this.attributes.class = [...classes].join(' ');
    }};
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getAttribute(key) { return this.attributes[key]; }
  addEventListener(event, callback) { this.events[event] = callback; }
  trigger(event) {
    this.events[event]?.({target: this, preventDefault() {}});
    this['on'+event]?.({target: this});
  }
}

async function load(tsv, expectError = false, currentConfig = config) {
  const elements = {};
  for (const match of html.matchAll(/<([\w-]+)[^>]*\bid="([^"]+)"[^>]*>/g)) elements[match[2]] = new Element(match[1], match[2]);
  elements['map-data'].textContent = metadata;
  const metrics = ['', 'Certified', 'In process', 'Pending training date'].map(status => {
    const element = new Element('button'); element.dataset.status = status; return element;
  });
  const document = {
    getElementById: id => elements[id], createElement: tag => new Element(tag), createElementNS: (_, tag) => new Element(tag),
    querySelectorAll: selector => selector === '.metric' ? metrics : [],
  };
  const errors = [], fetched = [];
  const fetch = async url => {
    fetched.push(url);
    if (url === './data/instructors.tsv') return {ok: true, text: async () => tsv};
    if (url === './data/locations.json') return {ok: true, json: async () => currentConfig};
    throw new Error('Unexpected request: '+url);
  };
  await vm.runInNewContext(script, {document, URL, fetch, console: {error: error => errors.push(error.message)}});
  assert.deepEqual(fetched.sort(), ['./data/instructors.tsv','./data/locations.json']);
  assert.equal(elements['map-content'].hidden, expectError);
  assert.equal(errors.length, expectError ? 1 : 0);
  return {elements, metrics, errors};
}

const header = ['name','institution','city','certification','www','orcid','github','project','last_verified'].join('\t');
const line = values => values.map(v => /[\t\n\r"]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v).join('\t');
const fixtureRows = [
  ['Example Álpha','Example institution A','Amsterdam','Certified','','','','Demo "project"','2026_12_17'],
  ['Example Beta','Example institution B; Example institution C','Delft; Eindhoven','In process','','','','Demo\tproject','2026-12-17'],
  ['Example Gamma','Example institution D','Oranjestad','Pending training date','','','','',''],
  ['Example Delta','Example institution E','Willemstad','Certified','','','','',''],
  ['Example Epsilon','','','Pending training date','','','','',''],
  ['Example Zeta','Example institution F','Leuven','Certified','','','','',''],
];
const fixture = '\uFEFF'+[header, ...fixtureRows.map(line)].join('\r\n')+'\r\n';

(async()=>{
  // Real data is read from the TSV, not from an embedded HTML payload.
  const realText = fs.readFileSync(path.join(root, 'data/instructors.tsv'), 'utf8');
  const actual = await load(realText);
  const n = Number(actual.elements['metric-all'].textContent);
  assert.ok(n > 0);
  assert.equal(actual.elements['directory-body'].children.length, Math.min(15,n));
  console.log(`Loaded current TSV: ${n} instructors, ${actual.elements['map-summary'].textContent}`);

  const {elements:e, metrics} = await load(fixture);
  const text = id => String(e[id].textContent);
  assert.equal(text('metric-all'),'6'); assert.equal(text('metric-certified'),'3');
  assert.equal(text('metric-process'),'1'); assert.equal(text('metric-pending'),'2');
  assert.equal(text('map-summary'),'4 mapped · 5 locations');
  assert.equal(text('directory-count'),'6 instructors');
  assert.equal(text('roster-date'),'Latest recorded verification: 17 December 2026');
  const labels = e['directory-body'].children.flatMap(row=>row.children[3].children.filter(x=>x.className==='project-label').map(x=>x.textContent));
  assert.deepEqual(labels,['Project: Demo "project"','Project: Demo\tproject']);
  metrics[1].trigger('click'); assert.equal(text('directory-count'),'3 instructors'); e.reset.trigger('click');
  const marker = label => [...e.markers.children,...e['island-markers'].children].find(x=>x.getAttribute('aria-label')===label);
  marker('Oranjestad, Aruba: 1 instructor').trigger('click'); assert.equal(text('directory-count'),'1 instructor'); e.reset.trigger('click');
  marker('Willemstad, Curaçao: 1 instructor').trigger('click'); assert.equal(text('directory-count'),'1 instructor'); e.reset.trigger('click');
  e.city.value='Delft';e.city.trigger('change');assert.equal(text('directory-count'),'1 instructor');
  e.institution.value='Example institution C';e.institution.trigger('change');assert.equal(text('directory-count'),'0 instructors');e.reset.trigger('click');
  e.unmapped.trigger('click');assert.equal(text('directory-count'),'2 instructors');e.reset.trigger('click');
  e.search.value='demo project';e.search.trigger('input');assert.equal(text('directory-count'),'0 instructors');e.reset.trigger('click');
  e.search.value='alpha';e.search.trigger('input');assert.equal(text('directory-count'),'1 instructor');e.reset.trigger('click');

  // Change only the TSV; the same index.html immediately sees the additional record.
  const added = ['Example New','Example institution A','Amsterdam','Certified','','','','','2026-12-18'];
  const updated = await load(fixture+line(added)+'\n');
  assert.equal(String(updated.elements['metric-all'].textContent),'7');
  assert.equal(String(updated.elements['roster-date'].textContent),'Latest recorded verification: 18 December 2026');
  // A new location can be added to the separate lookup without rebuilding HTML.
  const custom = JSON.parse(JSON.stringify(config));custom.locations['Example town']={latitude:52.1,longitude:5.1,label:[350,380]};
  const newCity = await load(fixture+line(['Example Town trainer','Example institution','Example town','Certified','','','','',''])+'\n', false, custom);
  assert.equal(String(newCity.elements['map-summary'].textContent),'5 mapped · 6 locations');
  await load('wrong\theader\n', true);
  console.log('PASS: external TSV and location loading, UTF-8/quoted fields, date, projects, statuses, paired affiliations, island filters, unmapped entries, live data edits, and invalid-data handling.');
})().catch(error=>{console.error(error);process.exit(1);});
