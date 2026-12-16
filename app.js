/* app.js - save editor UI. MIT license. */
(function () {
  'use strict';
  const G = window.GVAS;
  const $ = (s) => document.querySelector(s);

  // ------------------------------------------------------------ field catalogue
  // Friendly names for the fields we know. Anything not listed still shows up under "Other".
  const GROUPS = [
    { id: 'progress', title: 'Progress', desc: 'Keep level and XP consistent with each other, or the game may correct them on load.' },
    { id: 'souls', title: 'Souls and key items' },
    { id: 'unlocks', title: 'Drinks and skill items', desc: 'These are internal IDs. Adding an ID the game does not have can break the save, so only add values you have seen in another save.' },
    { id: 'endings', title: 'Endings' },
    { id: 'notes', title: 'Notes, paintings and tutorials' },
    { id: 'run', title: 'Current run' },
    { id: 'system', title: 'Settings' },
    { id: 'other', title: 'Other fields', desc: 'Fields this editor has no friendly name for yet.' },
  ];
  const FIELDS = {
    PlayerLevel: ['progress', 'Player level'],
    TotalXP: ['progress', 'Total XP'],
    Coins: ['progress', 'Coins'],
    LP: ['progress', 'LP'],
    GameLevel: ['progress', 'LEVEL', 'Current difficulty level.'],
    LevelWinCount: ['progress', 'Wins at this LEVEL'],
    AlcoholMax: ['progress', 'Max alcohol'],
    PersistentAlcoholMaxBonus: ['progress', 'Permanent max alcohol bonus', 'Can be negative.'],
    InitialActiveTrickCount: ['progress', 'Starting active tricks'],
    OneNightCount: ['progress', 'One-night count'],
    bHasWonAgainstFam: ['progress', 'Has beaten Femme'],
    LastSavedTime: ['progress', 'Last saved'],
    SaveDataVersion: ['progress', 'Save format version', 'Leave this alone. The game uses it to migrate old saves.'],

    AcquiredSoulCounts: ['souls', 'Souls owned', 'Soul ID and how many you hold.'],
    RecentAcquiredSoulIDs: ['souls', 'Recently acquired souls'],
    OwnedKeyItemIDs: ['souls', 'Key items owned'],
    EverAcquiredKeyItemIDs: ['souls', 'Key items ever acquired'],

    UnlockedDrinkIDs: ['unlocks', 'Unlocked drinks'],
    CurrentSkillItemIDs: ['unlocks', 'Current skill items'],
    SkillItemRanks: ['unlocks', 'Skill item ranks', 'Skill item ID and its rank.'],
    SeenSkillRanks: ['unlocks', 'Seen skill ranks'],
    EachRoundWinCounts: ['unlocks', 'Wins per round', 'Round number and wins.'],

    AchievedEndingIDs: ['endings', 'Endings achieved'],
    EndingIDsReachedThisRun: ['endings', 'Endings reached this run'],

    AcquiredTipIDs: ['notes', 'Notes acquired'],
    ReadTipIDs: ['notes', 'Notes read'],
    SeenPaintingIDs: ['notes', 'Paintings seen'],
    bHasSeenFamRuleSuggest: ['notes', 'Seen the rule suggestion'],
    bHasSeenFirstPlayHelp: ['notes', 'Seen the first-play help'],
    bHasSeenLevelHelp: ['notes', 'Seen the LEVEL help'],

    ClearRoundIndex: ['run', 'Cleared round index'],
    SearchState: ['run', 'Bar exploration in progress'],

    CultureName: ['system', 'Language code', 'For example en, ja, zh-Hans.'],
  };

  // ------------------------------------------------------------ JSON helpers
  function b64(u8) { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); }
  function unb64(s) { const t = atob(s); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  const replacer = (k, v) => typeof v === 'bigint' ? { $bigint: v.toString() } : v instanceof Uint8Array ? { $bytes: b64(v) } : v;
  const reviver = (k, v) => v && typeof v === 'object' ? ('$bigint' in v ? BigInt(v.$bigint) : '$bytes' in v ? unb64(v.$bytes) : v) : v;
  const snap = (x) => JSON.stringify(x, replacer);

  // ------------------------------------------------------------ state
  let state = null; // { name, bytes, save, original: Map(propName -> json) }

  function showError(msg) { const e = $('#error'); e.textContent = msg; e.hidden = !msg; }

  async function openFile(file) {
    showError('');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const save = G.parse(bytes);
      const check = G.serialize(save);
      if (check.length !== bytes.length || check.some((b, i) => b !== bytes[i])) {
        throw new Error('This save could not be read back identically, so editing it is not safe. Please open an issue on GitHub with the game version.');
      }
      state = { name: file.name, bytes, save, original: new Map(save.root.props.map(p => [p.name, snap(p)])) };
      render();
    } catch (err) {
      showError('Could not open ' + file.name + ': ' + (err.message || err));
    }
  }

  function changedProps() {
    if (!state) return [];
    return state.save.root.props.filter(p => state.original.get(p.name) !== snap(p)).map(p => p.name);
  }

  function refreshStatus() {
    const ch = changedProps();
    const st = $('#status');
    st.textContent = ch.length ? ch.length + (ch.length === 1 ? ' field changed: ' : ' fields changed: ') + ch.map(n => FIELDS[n] ? FIELDS[n][1] : n).join(', ') : 'No changes';
    st.classList.toggle('dirty', ch.length > 0);
    $('#undo').disabled = !ch.length;
    document.querySelectorAll('.field[data-prop]').forEach(el => el.classList.toggle('changed', ch.includes(el.dataset.prop)));
  }

  // ------------------------------------------------------------ element builders
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.append(k instanceof Node ? k : document.createTextNode(k));
    return el;
  }

  const INT_RANGE = {
    IntProperty: [-2147483648, 2147483647], Int8Property: [-128, 127], Int16Property: [-32768, 32767],
    UInt16Property: [0, 65535], UInt32Property: [0, 4294967295], ByteProperty: [0, 255],
  };

  let uid = 0;
  // editor for one scalar value; get/set close over where the value lives
  function scalarInput(type, get, set, id) {
    const t = type.name;
    const v = get();
    if (t === 'BoolProperty') {
      return h('input', { type: 'checkbox', id, checked: !!v, onchange: e => { set(e.target.checked); refreshStatus(); } });
    }
    if (t in INT_RANGE && typeof v === 'number') {
      const [lo, hi] = INT_RANGE[t];
      return h('input', {
        type: 'number', id, value: v, min: lo, max: hi, step: 1, inputmode: 'numeric',
        onchange: e => {
          let n = Math.trunc(Number(e.target.value));
          if (!Number.isFinite(n)) n = get();
          n = Math.min(hi, Math.max(lo, n));
          e.target.value = n; set(n); refreshStatus();
        },
      });
    }
    if (t === 'FloatProperty' || t === 'DoubleProperty') {
      return h('input', { type: 'number', id, value: v, step: 'any', onchange: e => { const n = Number(e.target.value); if (Number.isFinite(n)) set(n); else e.target.value = get(); refreshStatus(); } });
    }
    if (typeof v === 'bigint') {
      return h('input', { type: 'text', id, value: v.toString(), inputmode: 'numeric', onchange: e => { try { set(BigInt(e.target.value.trim())); } catch { e.target.value = get().toString(); } refreshStatus(); } });
    }
    if (typeof v === 'string') {
      return h('input', { type: 'text', id, value: v, spellcheck: 'false', onchange: e => { set(e.target.value); refreshStatus(); } });
    }
    if (v && v.kind === 'enumName') {
      return h('input', { type: 'text', id, value: v.name, spellcheck: 'false', onchange: e => { v.name = e.target.value; refreshStatus(); } });
    }
    return h('span', { class: 'raw' }, 'Not editable here');
  }

  function isScalarType(t) {
    return !['StructProperty', 'ArrayProperty', 'SetProperty', 'MapProperty'].includes(t.name);
  }

  function defaultFor(type, sample) {
    switch (type.name) {
      case 'BoolProperty': return false;
      case 'Int64Property': case 'UInt64Property': return 0n;
      case 'StrProperty': case 'NameProperty': case 'EnumProperty': return '';
      default: return typeof sample === 'string' ? '' : 0;
    }
  }

  function parseScalar(type, text) {
    const t = type.name;
    text = text.trim();
    if (text === '') return undefined;
    if (t in INT_RANGE) { const n = Math.trunc(Number(text)); const [lo, hi] = INT_RANGE[t]; return Number.isFinite(n) && n >= lo && n <= hi ? n : undefined; }
    if (t === 'FloatProperty' || t === 'DoubleProperty') { const n = Number(text); return Number.isFinite(n) ? n : undefined; }
    if (t === 'Int64Property' || t === 'UInt64Property') { try { return BigInt(text); } catch { return undefined; } }
    if (t === 'BoolProperty') return /^(1|true|yes)$/i.test(text);
    return text;
  }

  // chips for arrays/sets of scalars
  function chipList(list, elemType, datalistId) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const chips = h('div', { class: 'chips' });
      list.items.forEach((x, i) => {
        chips.append(h('span', { class: 'chip' }, String(typeof x === 'object' && x ? x.name : x),
          h('button', { type: 'button', 'aria-label': 'Remove ' + x, onclick: () => { list.items.splice(i, 1); draw(); refreshStatus(); } }, '×')));
      });
      if (!list.items.length) chips.append(h('span', { class: 'raw' }, 'Empty'));
      const inp = h('input', { type: 'text', placeholder: 'Add a value', list: datalistId, spellcheck: 'false', inputmode: elemType.name in INT_RANGE ? 'numeric' : undefined });
      const add = () => {
        const v = parseScalar(elemType, inp.value);
        if (v === undefined) { inp.setCustomValidity('Not a valid value for ' + elemType.name); inp.reportValidity(); return; }
        if (list.kind === 'set' || list.items.some(x => x === v)) {
          if (list.items.some(x => x === v)) { inp.setCustomValidity('Already in the list'); inp.reportValidity(); return; }
        }
        list.items.push(v); draw(); refreshStatus();
        wrap.querySelector('input').focus();
      };
      inp.addEventListener('input', () => inp.setCustomValidity(''));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      wrap.append(chips, h('div', { class: 'add' }, inp, h('button', { type: 'button', class: 'mini', onclick: add }, 'Add')));
    };
    draw();
    return wrap;
  }

  // table for maps with scalar keys and scalar values
  function mapTable(map, kt, vt, datalistId) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const list = h('div', { class: 'kv' });
      map.entries.forEach((entry, i) => {
        const id = 'f' + (++uid);
        const simple = isScalarType(vt);
        const keyText = typeof entry[0] === 'object' && entry[0] ? (entry[0].name ?? snap(entry[0])) : String(entry[0]);
        list.append(h('div', { class: 'kv-row' + (simple ? '' : ' complex') },
          h('label', { class: 'k', for: id }, keyText),
          simple ? scalarInput(vt, () => entry[1], v => { entry[1] = v; }, id) : nodeEditor(vt, entry[1], () => entry[1], v => { entry[1] = v; }),
          h('button', { type: 'button', class: 'rm', 'aria-label': 'Remove ' + keyText, onclick: () => { map.entries.splice(i, 1); draw(); refreshStatus(); } }, '×')));
      });
      wrap.append(map.entries.length ? list : h('p', { class: 'raw' }, 'Empty'));
      if (isScalarType(kt) && isScalarType(vt)) {
        const kin = h('input', { type: 'text', placeholder: 'New key', list: datalistId, spellcheck: 'false' });
        const vin = h('input', { type: 'text', placeholder: 'Value', inputmode: 'numeric' });
        const add = () => {
          const k = parseScalar(kt, kin.value);
          const v = vin.value.trim() === '' ? defaultFor(vt) : parseScalar(vt, vin.value);
          if (k === undefined) { kin.setCustomValidity('Not a valid key'); kin.reportValidity(); return; }
          if (v === undefined) { vin.setCustomValidity('Not a valid value'); vin.reportValidity(); return; }
          if (map.entries.some(e => e[0] === k)) { kin.setCustomValidity('This key already exists'); kin.reportValidity(); return; }
          map.entries.push([k, v]); draw(); refreshStatus();
        };
        [kin, vin].forEach(x => { x.addEventListener('input', () => x.setCustomValidity('')); x.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }); });
        wrap.append(h('div', { class: 'map-tools' }, kin, vin, h('button', { type: 'button', class: 'mini', onclick: add }, 'Add')));
      }
    };
    draw();
    return wrap;
  }

  function dateEditor(v) {
    const d = G.ticksToDate(v.ticks);
    const pad = n => String(n).padStart(2, '0');
    const local = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return h('input', {
      type: 'datetime-local', value: local,
      onchange: e => { const nd = new Date(e.target.value); if (!isNaN(nd)) { v.ticks = G.dateToTicks(nd); refreshStatus(); } },
    });
  }

  // generic editor for any value of any type
  function nodeEditor(type, value, get, set, datalistId) {
    if (isScalarType(type)) return scalarInput(type, get, set, 'f' + (++uid));
    if (type.name === 'StructProperty') {
      if (value.kind === 'native') {
        if (value.struct === 'DateTime') return dateEditor(value);
        return h('span', { class: 'raw' }, value.struct + ' (not editable here)');
      }
      return structEditor(value);
    }
    if (type.name === 'ArrayProperty' || type.name === 'SetProperty') {
      const et = type.inner[0];
      if (isScalarType(et)) return chipList(value, et, datalistId);
      // array of structs
      const wrap = h('div', { class: 'nested' });
      const draw = () => {
        wrap.replaceChildren();
        value.items.forEach((item, i) => {
          wrap.append(h('div', { class: 'field wide' },
            h('span', { class: 'label' }, (et.inner[0] ? et.inner[0].name : 'Item') + ' ' + (i + 1)),
            nodeEditor(et, item, () => value.items[i], v => { value.items[i] = v; }),
            h('div', { class: 'map-tools' },
              h('button', { type: 'button', class: 'mini', onclick: () => { value.items.splice(i + 1, 0, JSON.parse(snap(item), reviver)); draw(); refreshStatus(); } }, 'Duplicate'),
              h('button', { type: 'button', class: 'mini', onclick: () => { value.items.splice(i, 1); draw(); refreshStatus(); } }, 'Remove'))));
        });
        if (!value.items.length) wrap.append(h('p', { class: 'raw' }, 'Empty'));
      };
      draw();
      return wrap;
    }
    if (type.name === 'MapProperty') return mapTable(value, type.inner[0], type.inner[1], datalistId);
    return h('span', { class: 'raw' }, 'Not editable here');
  }

  function structEditor(struct) {
    const wrap = h('div', { class: 'nested' });
    for (const p of struct.props) wrap.append(propField(p, false));
    return wrap;
  }

  function propField(p, top) {
    const meta = FIELDS[p.name];
    const label = meta ? meta[1] : p.name;
    const hint = meta && meta[2];
    const wide = !isScalarType(p.type) && !(p.type.name === 'StructProperty' && p.value && p.value.kind === 'native');
    const isDate = p.value && p.value.kind === 'native' && p.value.struct === 'DateTime';
    const field = h('div', { class: 'field' + (wide ? ' wide' : '') + (isDate ? ' span2' : ''), 'data-prop': top ? p.name : null });
    if (p.raw) {
      field.append(h('span', { class: 'label' }, label), h('span', { class: 'key' }, p.name + ' · ' + G.typeToString(p.type)),
        h('span', { class: 'raw' }, 'Kept as-is (' + p.raw.length + ' bytes). This editor cannot read this field yet.'));
      return field;
    }
    const get = () => p.value;
    const set = v => { p.value = v; };
    if (p.type.name === 'BoolProperty') {
      const id = 'f' + (++uid);
      field.append(h('label', { class: 'toggle', for: id }, scalarInput(p.type, get, set, id), h('span', {}, label)), h('span', { class: 'key' }, p.name));
    } else {
      const id = 'f' + (++uid);
      const ed = isScalarType(p.type) ? scalarInput(p.type, get, set, id) : nodeEditor(p.type, p.value, get, set, datalistFor(p.name));
      field.append(isScalarType(p.type) ? h('label', { for: id }, label) : h('span', { class: 'label' }, label), h('span', { class: 'key' }, p.name), ed);
    }
    if (hint) field.append(h('p', { class: 'hint' }, hint));
    return field;
  }

  // suggestions for name fields, collected from the save itself
  function collectNames() {
    const sets = { souls: new Set(), keys: new Set(), notes: new Set(), paintings: new Set() };
    const pr = n => state.save.root.props.find(p => p.name === n);
    const items = n => { const p = pr(n); return p && p.value && p.value.items ? p.value.items : []; };
    const mp = pr('AcquiredSoulCounts');
    if (mp && mp.value && mp.value.entries) mp.value.entries.forEach(e => sets.souls.add(e[0]));
    items('RecentAcquiredSoulIDs').forEach(x => sets.souls.add(x));
    items('OwnedKeyItemIDs').concat(items('EverAcquiredKeyItemIDs')).forEach(x => sets.keys.add(x));
    items('AcquiredTipIDs').concat(items('ReadTipIDs')).forEach(x => sets.notes.add(x));
    items('SeenPaintingIDs').forEach(x => sets.paintings.add(x));
    return sets;
  }
  function datalistFor(name) {
    if (/Soul/.test(name)) return 'dl-souls';
    if (/KeyItem/.test(name)) return 'dl-keys';
    if (/TipIDs/.test(name)) return 'dl-notes';
    if (/Painting/.test(name)) return 'dl-paintings';
    return undefined;
  }

  // ------------------------------------------------------------ render
  function render() {
    $('#drop').hidden = true;
    $('#editor').hidden = false;
    $('#fname').textContent = state.name;
    const root = $('#groups');
    root.replaceChildren();

    const names = collectNames();
    for (const [k, set] of Object.entries(names)) {
      root.append(h('datalist', { id: 'dl-' + k }, [...set].map(v => h('option', { value: v }))));
    }

    const byGroup = new Map(GROUPS.map(g => [g.id, []]));
    for (const p of state.save.root.props) {
      const g = FIELDS[p.name] ? FIELDS[p.name][0] : 'other';
      byGroup.get(g).push(p);
    }
    for (const g of GROUPS) {
      const props = byGroup.get(g.id);
      if (!props.length) continue;
      // keep catalogue order for known fields
      props.sort((a, b) => (Object.keys(FIELDS).indexOf(a.name) + 1 || 999) - (Object.keys(FIELDS).indexOf(b.name) + 1 || 999));
      const grid = h('div', { class: 'grid' }, props.map(p => propField(p, true)));
      root.append(h('section', { class: 'group', 'aria-labelledby': 'g-' + g.id },
        h('h3', { id: 'g-' + g.id }, g.title), g.desc ? h('p', { class: 'gdesc' }, g.desc) : null, grid));
    }
    refreshStatus();
  }

  function download(bytes, name, mime) {
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ------------------------------------------------------------ wiring
  const drop = $('#drop'), file = $('#file');
  drop.addEventListener('click', e => { if (!e.target.closest('details')) file.click(); });
  drop.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === drop) { e.preventDefault(); file.click(); } });
  $('#pick').addEventListener('click', e => { e.stopPropagation(); file.click(); });
  file.addEventListener('change', () => { if (file.files[0]) openFile(file.files[0]); file.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) drop.classList.remove('over'); }));
  document.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) openFile(f); });

  $('#download').addEventListener('click', () => {
    try { download(G.serialize(state.save), state.name, 'application/octet-stream'); }
    catch (err) { showError('Could not build the save: ' + (err.message || err)); }
  });
  $('#undo').addEventListener('click', () => {
    state.save = G.parse(state.bytes);
    render();
  });
  $('#other').addEventListener('click', () => {
    if (changedProps().length && !confirm('Discard your changes and open another file?')) return;
    state = null; $('#editor').hidden = true; $('#drop').hidden = false; file.click();
  });
  $('#exportJson').addEventListener('click', () => {
    download(JSON.stringify(state.save, replacer, 2), state.name.replace(/\.sav$/i, '') + '.json', 'application/json');
  });
  $('#importJson').addEventListener('click', () => $('#jsonFile').click());
  $('#jsonFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text(), reviver);
      G.serialize(data); // validates structure
      state.save = data;
      render();
    } catch (err) { showError('Could not import ' + f.name + ': ' + (err.message || err)); }
  });
  window.addEventListener('beforeunload', e => { if (state && changedProps().length) { e.preventDefault(); e.returnValue = ''; } });
})();
