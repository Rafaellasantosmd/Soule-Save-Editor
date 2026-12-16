// Usage: node tests/roundtrip.js GameData.sav [SystemData.sav ...]
// Parses each save, prints its fields and checks that writing it back gives identical bytes.
const fs = require('fs');
const path = require('path');
const G = require(path.join(__dirname, '..', 'gvas.js'));

const big = (k, x) => (typeof x === 'bigint' ? x.toString() : x);

function dump(struct, ind = '') {
  for (const p of struct.props) {
    const t = G.typeToString(p.type);
    if (p.raw) { console.log(ind + p.name, t, 'RAW', p.raw.length, p.rawReason); continue; }
    const v = p.value;
    if (v && v.kind === 'tagged') { console.log(ind + p.name, t); dump(v, ind + '  '); }
    else if (v && v.kind === 'array') console.log(ind + p.name, t, JSON.stringify(v.items, big).slice(0, 160));
    else if (v && v.kind === 'map') console.log(ind + p.name, t, JSON.stringify(v.entries, big).slice(0, 160));
    else console.log(ind + p.name, t, JSON.stringify(v, big));
  }
}

let failed = false;
for (const f of process.argv.slice(2)) {
  const bytes = new Uint8Array(fs.readFileSync(f));
  const s = G.parse(bytes);
  console.log('==', f, '| UE', s.header.engine.major + '.' + s.header.engine.minor, '|', s.header.className);
  dump(s.root);
  const out = G.serialize(s);
  const same = out.length === bytes.length && out.every((b, i) => b === bytes[i]);
  console.log(same ? 'ROUND-TRIP OK' : 'ROUND-TRIP FAILED (' + out.length + ' vs ' + bytes.length + ' bytes)');
  if (!same) failed = true;
}
process.exit(failed ? 1 : 0);
