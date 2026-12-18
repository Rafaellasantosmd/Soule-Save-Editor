/* app.js - save editor UI. MIT license. */
(function () {
  'use strict';
  const G = window.GVAS;
  const $ = (s) => document.querySelector(s);

  // ------------------------------------------------------------ motion (anime.js, optional)
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const A = () => (!RM && window.anime) ? window.anime : null;
  function fxIn(els, delay = 0) {
    const a = A(); if (!a || !els.length) return;
    a({ targets: els, translateY: [28, 0], opacity: [0, 1], delay: a.stagger(70, { start: delay }), duration: 800, easing: 'easeOutExpo' });
  }
  function fxPop(els) {
    const a = A(); if (!a || !els || (els.length === 0)) return;
    a({ targets: els, scale: [0.82, 1], delay: a.stagger ? a.stagger(40) : 0, duration: 750, easing: 'easeOutElastic(1, .55)' });
  }
  function fxFlash(el) { if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  function jumpTo(el, then) {
    if (!el) return;
    el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => { fxFlash(el); if (then) then(); }, RM ? 0 : 520);
  }

  // ------------------------------------------------------------ game art
  // Art and achievement icons, loaded from Steam's CDN (not stored in this repo).
  const CDN = 'https://shared.fastly.steamstatic.com/community_assets/images/apps/4150720/';
  const STORE = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4150720/';
  const PAGE_BG = STORE + '26c47eaf07ba6e9b51fd7f0065a17a3617ada8c8/page_bg_raw.jpg';
  const shot = (h, size) => STORE + h + '/ss_' + h + '.' + (size || '1920x1080') + '.jpg';
  // Official animated clips from the Steam store page (the store's "GIFs").
  const CLIPS = {
    cheers: 'b1a1b02a76b59f65a767367378c8d125',
    pour: '83ede52881245470cf2161866a3b8f9e',
    deal: '0df7250d592311e528c91f5cdbc41f7f',
    passout: 'ce3469e05a50b15a20488149a3c2b30d',
    party: '4e0302d56709b9f6c595d1bbc2eaa331',
  };
  const clipObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const e of entries) { const v = e.target; if (e.isIntersecting && !RM) v.play().catch(() => {}); else v.pause(); }
  }, { threshold: 0.15 }) : null;
  function clip(key, cls) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    if (cls) v.className = cls;
    for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) {
      const src = document.createElement('source'); src.src = STORE + 'extras/' + CLIPS[key] + '.' + ext; src.type = type; v.append(src);
    }
    v.addEventListener('error', () => v.remove(), true);
    if (clipObserver) clipObserver.observe(v); else if (!RM) v.autoplay = true;
    return v;
  }
  // Femme's in-game sprite animations (shared by @jordan1oi on X), background removed, in img/.
  const STICKERS = ['celebrate', 'sip', 'cheers', 'lean', 'sleepy', 'shock', 'happy', 'smug'];
  const stickerObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { stickerObserver.unobserve(e.target); fxPop(e.target); }
  }, { threshold: 0.3 }) : null;
  function sticker(key, cls, caption) {
    const img = h('img', { src: 'img/femme-' + key + '.webp', alt: '', loading: 'lazy', decoding: 'async' });
    const f = h('figure', { class: 'sticker ' + (cls || ''), 'aria-hidden': 'true' }, img, caption ? h('figcaption', {}, caption) : null);
    img.onerror = () => f.remove();
    if (stickerObserver) stickerObserver.observe(f);
    return f;
  }
  const SHOTS = {
    bar: '4a7e5afcd338d786241a08a8bfb7ebeabec2ffd4',
    table: 'f354b24b2641c24ef45b396f5da6b117ed872d6a',
    lean: 'e9051c7be3d5b8b7ccdc05518d3e278fc575485f',
    drunk: 'c5f4cd66f44b37b84925581a9d3d5679902416d3',
    restroom: '41a075ad28ad98358922f03c251ce336aeb5a7dc',
    hall: '71646f42503d6d8ca24bcf3f4277533c6dfae8ff',
    cards: '48edaab1d821ef2e8ffc3e233363ceb6b3c04a5d',
  };
  const ICON = {
    // colour versions
    pukey: 'ce7bf23e0b11f7dbf5aaab25c8c91f73c9ee2275',
    deception: '8ff89469008456e2e264af16515cf47dca4afe4c',
    water: '86f4be4bf84ff28915756a1eb5c3e8e06d6ad415',
    satavodka: '9d8cdda04d6ca26fd9159a2e15fcc36ee4ae9f94',
    lucifabsinthe: '0adb8bbd6c033cef96326da2733d7b37e9e8edc2',
    mammotreau: '6fc252d8447051861b880938e0b385d44a54b274',
    belphemead: 'e398ad2229890d5e45f5424451ab56ff55114081',
    beelzebourbon: '672a2d6087d1964ef6795ec4d0c01f240bd4550c',
    hellspirytus: '0b55ebb1e3457ddc81d433293bb2f55469cc625c',
    leviavit: '8507c7183afd340db73725fcb4e4704cf8c0fd77',
    asmoretto: '2824bf155e899f7f26235b728850b84bf5261481',
    oneNight: '8e645c7a78b278b6812b0c242d0a1d0ab0738b50',
    pukeyKiss: '31d8f6ebbb3de20de8267c10a04f72ceee821216',
    delirium: 'a3be109d591ed360d762c386572fe755e69cd02d',
    ninetyNine: '1bd6c3dd88afa50789528069a2362058fd83fd31',
    badBuzz: '91ed345a65d81edc643d0b7dfc4e4ade745ed5dc',
    flatBroke: '4f8e362deb85271a868cfdb81bb2897f0a27b4e1',
    // only the grey version is known so far
    firstToast: 'b4cc8a015a753b2af6368532b91974f8053923d2',
    cocytus: '0939739f84e03ecfe502c305f6682c3256d403ab',
    engagement: 'a060c2aff396035ea4a6d90e256bcc2977e79637',
    astaquila: '6d492f81135272aa1c15943b984920f6adebd8c3',
  };
  const iconUrl = (k) => CDN + ICON[k] + '.jpg';
  function iconImg(k, cls, alt) {
    const img = document.createElement('img');
    img.src = iconUrl(k); img.alt = alt || ''; img.decoding = 'async';
    if (cls) img.className = cls;
    img.onerror = () => { img.style.visibility = 'hidden'; };
    return img;
  }

  // ------------------------------------------------------------ game data
  // Names come from the community wikis and are matched to the save's internal IDs:
  // drinks by the game's texture numbers (hellmouth-010, lucifabsinthe-050...),
  // cards and endings by the in-game order the wikis list, checked against real saves.
  const SINS = {
    WRATH: ['Wrathful', 'satavodka'], PRIDE: ['Prideful', 'lucifabsinthe'], GREED: ['Greedy', 'mammotreau'],
    SLOTH: ['Slothful', 'belphemead'], GLUTTONY: ['Gluttonous', 'beelzebourbon'], ENVY: ['Envious', 'leviavit'],
    LUST: ['Lustful', 'asmoretto'],
  };
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
  // All 54 soul IDs as they exist in the game files (DA_Soul_*), matched to the wiki's 54 names.
  const SOULS = {};
  for (const [k, [adj, icon]] of Object.entries(SINS)) {
    for (let n = 1; n <= 4; n++) SOULS['SOULS_UNIQUE_' + k + '0' + n] = [adj + ' Soul ' + ROMAN[n], icon, 'Sin'];
    SOULS['SOULS_COMMON_' + k + '05'] = [adj + ' Soul V', icon, 'Sin'];
  }
  [1, 2, 3].forEach(n => { SOULS['SOULS_UNIQUE_DAREKA0' + n] = ['Lost Soul ' + ROMAN[n], 'deception', 'Lost']; });
  [1, 2, 3].forEach(n => { SOULS['SOULS_UNIQUE_ICE0' + n] = ['Cursed Soul ' + ROMAN[n], 'badBuzz', 'Cursed']; });
  Object.entries({ CHARITY: 'Benevolent', COURAGE: 'Courageous', FAITH: 'Faithful', HOPE: 'Hopeful', JUSTICE: 'Just', ORDER: 'Disciplined', PRUDENCE: 'Prudent' })
    .forEach(([k, v]) => { SOULS['SOULS_UNIQUE_' + k + '01'] = [v + ' Soul', 'water', 'Virtue']; });
  SOULS.SOULS_SPECIAL_GOLD01 = ['Golden Soul', 'flatBroke', 'Key'];
  SOULS.SOULS_SPECIAL_SILVER01 = ['Silver Soul', 'flatBroke', 'Key'];
  SOULS.SOULS_COMMON_BLESSED01 = ['Blessed Soul', 'pukey', 'One round'];
  SOULS.SOULS_COMMON_DRUNKARD01 = ["Drunkard's Soul", 'pukey', 'One round'];
  SOULS.SOULS_COMMON_MISER01 = ["Miser's Soul", 'pukey', 'One round'];
  SOULS.SOULS_COMMON_REJECTION01 = ['Intolerant Soul', 'pukey', 'One round'];
  const soulInfo = (id) => SOULS[id] ? { name: SOULS[id][0], icon: SOULS[id][1], sure: true } : null;
  const KEY_ITEMS = { KEY_SILVER: ['Silver Key', null], KEY_GOLD: ['Golden Key', null], KEY_GODDESS_FRAGMENT: ['Goddess Fragment', 'delirium'] };
  function keyInfo(id) { const k = KEY_ITEMS[id]; return k ? { name: k[0], icon: k[1], sure: true } : null; }
  const SOUL_SUGGESTIONS = Object.keys(SOULS);

  // id: [name, icon, ABV, how you get it]
  const DRINKS = {
    10: ['Hellmouth', null, '1', 'Always on the menu'],
    20: ['Hellquila', null, '5', 'Always on the menu'],
    30: ['Water', 'water', '-3', "Femme's rules"],
    40: ['Hellspirytus', 'hellspirytus', '9', "Femme's rules"],
    50: ['Lucifabsinthe', 'lucifabsinthe', '1', 'Prideful Soul I'],
    60: ['Belphemead', 'belphemead', '1', 'Slothful Soul I'],
    70: ['Asmoretto', 'asmoretto', '1', 'Lustful Soul I'],
    80: ['Satavodka', 'satavodka', '5', 'Wrathful Soul I'],
    90: ['Mammotreau', 'mammotreau', '5', 'Greedy Soul I'],
    100: ['Leviavit', 'leviavit', '5', 'Envious Soul I'],
    110: ['Beelzebourbon', 'beelzebourbon', '5', 'Gluttonous Soul I'],
    120: ['Astaquila', 'astaquila', '=Femme', 'Goddess Fragment'],
  };
  // Water, Hellspirytus and Astaquila only show up through a rule during a round, so unlocking them in the save does nothing
  const ROUND_ONLY = new Set([30, 40, 120]);
  const drinkInfo = (id) => DRINKS[id] ? { name: DRINKS[id][0], icon: DRINKS[id][1], sure: true } : null;

  // id: [name, icon, soul line that levels it]
  const CARDS = {
    1: ['Check', 'deception', 'Lost Souls'],
    2: ['Double-Fist', 'deception', 'Lost Souls'],
    3: ['Cool Off', 'deception', 'Lost Souls'],
    4: ["Demon's Blessing", 'mammotreau', 'Greedy Souls'],
    5: ['Bell of Confusion', 'belphemead', 'Slothful Souls'],
    6: ['Breakthrough', 'satavodka', 'Wrathful Souls'],
    7: ['Doping', 'beelzebourbon', 'Gluttonous Souls'],
    8: ['Heaven or Hell', 'lucifabsinthe', 'Prideful Souls'],
    9: ['Pukey Kiss', 'pukeyKiss', 'Lustful Souls'],
    10: ['Resetting Shot', 'leviavit', 'Envious Souls'],
  };
  const cardInfo = (id) => CARDS[id] ? { name: CARDS[id][0], icon: CARDS[id][1], sure: true }
    : (id >= 101 && id <= 204) ? { name: 'Special card #' + id, icon: 'pukeyKiss', sure: false } : null;
  const LEVELS = ['Lv. 1', 'Lv. 2', 'Lv. 3', 'MAX'];
  const LEVEL_BTN = ['1', '2', '3', 'MAX'];

  // id: [name, type, css class]
  const ENDINGS = {
    1: ['PERDITION', 'Game over', 'over'],
    2: ['LUSSURIA', 'Secret', ''],
    3: ['RIVEDER LE STELLE', 'Branch', ''],
    4: ["I'm In", 'Branch', ''],
    5: ['DARLING DIED', 'Game over', 'over'],
    6: ['SELF-POLLUTION', 'Game over', 'over'],
    7: ["PANDORA'S BOX", 'Secret', ''],
    8: ['BEHOLD, HELL IS WITHIN YOU', 'Branch', ''],
    9: ['GODDESS REGAINED', 'True ending', 'true'],
    10: ['PARADISE LOST', 'Main ending', ''],
    11: ['A TOAST TO HELL', 'Final ending', 'true'],
  };
  const endingInfo = (id) => ENDINGS[id] ? { name: ENDINGS[id][0], icon: null, sure: true } : null;

  // ------------------------------------------------------------ field catalogue
  // Friendly names for the fields we know. Anything not listed still shows up under "Other".
  const GROUPS = [
    { id: 'progress', art: 'bar', sticker: 'smug', icon: 'pukey', tag: 'Your night so far', title: 'Progress', desc: 'Keep player level and XP consistent with each other, or the game may correct them on load.' },
    { id: 'souls', art: 'lean', sticker: 'shock', icon: 'flatBroke', tag: '54 in the game', title: 'Souls and keys', desc: 'Every soul ID in the game files, with its name from the wiki. Owning a soul gives its bonus when the save loads.' },
    { id: 'drinks', art: 'table', sticker: 'lean', icon: 'mammotreau', tag: "Hell's liquor", title: 'Drinks', desc: 'Switch a bottle on to add it to your unlocked drinks. Water, Hellspirytus and Astaquila only appear through a rule during a round, so switching them on here does nothing.' },
    { id: 'cards', art: 'cards', sticker: 'celebrate', icon: 'deception', tag: 'Drunken Deception', title: 'Cards', desc: 'Card levels normally come from souls. Pick a level to change it.' },
    { id: 'endings', art: 'drunk', sticker: 'sleepy', icon: 'badBuzz', tag: '11 endings', title: 'Endings', desc: 'Endings you have seen. Numbers follow the wiki\'s ending list.' },
    { id: 'notes', art: 'restroom', icon: 'oneNight', tag: 'Around the bar', title: 'Notes and tutorials' },
    { id: 'run', art: 'hall', icon: 'ninetyNine', tag: 'Right now', title: 'Current run' },
    { id: 'system', icon: 'water', tag: 'SystemData', title: 'Settings' },
    { id: 'other', icon: 'pukeyKiss', tag: 'Unmapped', title: 'Other fields', desc: 'Fields this editor has no friendly name for yet.' },
  ];
  const LABELERS = {
    AcquiredSoulCounts: soulInfo, RecentAcquiredSoulIDs: soulInfo,
    OwnedKeyItemIDs: keyInfo, EverAcquiredKeyItemIDs: keyInfo,
    UnlockedDrinkIDs: drinkInfo, CurrentSkillItemIDs: cardInfo, SeenSkillRanks: cardInfo, SkillItemRanks: cardInfo,
    AchievedEndingIDs: endingInfo, EndingIDsReachedThisRun: endingInfo,
  };
  const FIELD_ICONS = { Coins: 'flatBroke', AlcoholMax: 'hellspirytus', OneNightCount: 'oneNight', bHasWonAgainstFam: 'delirium', PlayerLevel: 'ninetyNine' };
  const FIELDS = {
    PlayerLevel: ['progress', 'Player level', 'Tip: change Total XP instead. The game works the level out from your XP.'],
    TotalXP: ['progress', 'Total XP', 'Applies after you finish one showdown; your level updates with it.', 'works'],
    Coins: ['progress', 'Coins', 'Applies as soon as you load the save.', 'works'],
    LP: ['progress', 'LP'],
    GameLevel: ['progress', 'LEVEL', 'Story level, 1 to 4.'],
    LevelWinCount: ['progress', 'Wins at this LEVEL'],
    AlcoholMax: ['progress', 'Max alcohol', 'The game recalculates this from your level when it loads, so editing it does not stick.', 'recalc'],
    Difficulty: ['progress', 'Difficulty', 'Challenge mode only.'],
    CurrentAlcohol: ['run', 'Your current intoxication'],
    FamCurrentAlcohol: ['run', "Femme's current intoxication"],
    PersistentAlcoholMaxBonus: ['progress', 'Permanent max alcohol bonus', 'Can be negative: Cool Off lowers it.'],
    InitialActiveTrickCount: ['progress', 'Starting active tricks'],
    OneNightCount: ['progress', 'Nights with Femme', 'The third night ends the run in LUSSURIA.'],
    bHasWonAgainstFam: ['progress', 'Has beaten Femme'],
    LastSavedTime: ['progress', 'Last saved'],
    EachRoundWinCounts: ['progress', 'Wins per round', 'Round number and wins.'],
    SaveDataVersion: ['progress', 'Save format version', 'Leave this alone. The game uses it to migrate old saves.'],

    AcquiredSoulCounts: ['souls', 'Souls owned', 'Soul ID and how many you hold.'],
    RecentAcquiredSoulIDs: ['souls', 'Recently acquired souls'],
    OwnedKeyItemIDs: ['souls', 'Key items owned'],
    EverAcquiredKeyItemIDs: ['souls', 'Key items ever acquired'],

    UnlockedDrinkIDs: ['drinks', 'Unlocked drinks'],

    SkillItemRanks: ['cards', 'Card levels'],
    CurrentSkillItemIDs: ['cards', 'Active cards', 'Card IDs the save lists as active.'],
    SeenSkillRanks: ['cards', 'Card levels already shown', 'The game uses this to know which upgrades it has announced.'],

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
      drawTally.prev = null;
      render();
      $('#editor').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      fxIn([...document.querySelectorAll('#groups > .group')].slice(0, 4), 250);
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
    st.textContent = ch.length ? ch.length + (ch.length === 1 ? ' change ready' : ' changes ready') + ' to download' : 'No changes yet';
    const list = $('#changes');
    const before = new Set([...list.querySelectorAll('li')].map(li => li.dataset.prop));
    list.replaceChildren(...ch.map(n => h('li', { 'data-prop': n },
      h('button', { type: 'button', title: 'Show this field', onclick: () => jumpTo(document.querySelector('.field[data-prop="' + n + '"]')) }, describeChange(n)))));
    list.hidden = !ch.length;
    const fresh = [...list.querySelectorAll('li')].filter(li => !before.has(li.dataset.prop));
    const a = A(); if (a && fresh.length) a({ targets: fresh, translateX: [-16, 0], opacity: [0, 1], delay: a.stagger(60), duration: 500, easing: 'easeOutQuad' });
    st.classList.toggle('dirty', ch.length > 0);
    $('#undo').disabled = !ch.length;
    document.querySelectorAll('.field[data-prop]').forEach(el => el.classList.toggle('changed', ch.includes(el.dataset.prop)));
    drawTally();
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

  // friendly name (+ icon) for a value, or null
  function labelParts(x, labeler) {
    const info = labeler ? labeler(x) : null;
    if (!info) return null;
    const name = h('b', {}, info.name, info.sure ? null : h('span', { class: 'guess', title: 'Best guess from the wiki naming pattern' }, ' ?'));
    return { info, name, icon: info.icon ? iconImg(info.icon) : null };
  }

  // chips for arrays/sets of scalars
  function chipList(list, elemType, datalistId, labeler) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const chips = h('div', { class: 'chips' });
      list.items.forEach((x, i) => {
        const raw = String(typeof x === 'object' && x ? x.name : x);
        const lp = labelParts(x, labeler);
        chips.append(h('span', { class: 'chip', title: lp ? raw : null }, lp ? [lp.icon, lp.name] : raw,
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
  function mapTable(map, kt, vt, datalistId, labeler) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const list = h('div', { class: 'kv' });
      // show labelled entries grouped by name; the save keeps its own order
      const order = map.entries.slice();
      if (labeler) {
        const keyOf = e => { const i = labeler(e[0]); return i ? '0' + i.name : '1' + String(e[0]); };
        order.sort((a, b) => keyOf(a).localeCompare(keyOf(b), 'en', { numeric: true }));
      }
      order.forEach((entry) => {
        const id = 'f' + (++uid);
        const simple = isScalarType(vt);
        const keyText = typeof entry[0] === 'object' && entry[0] ? (entry[0].name ?? snap(entry[0])) : String(entry[0]);
        const lp = labelParts(entry[0], labeler);
        list.append(h('div', { class: 'kv-row' + (simple ? '' : ' complex') },
          labeler ? (lp && lp.icon ? lp.icon : h('span', { class: 'noicon', 'aria-hidden': 'true' })) : null,
          lp ? h('label', { class: 'k', for: id }, lp.name, h('small', {}, keyText))
             : h('label', { class: 'k raw-key', for: id }, keyText),
          simple ? scalarInput(vt, () => entry[1], v => { entry[1] = v; }, id) : nodeEditor(vt, entry[1], () => entry[1], v => { entry[1] = v; }),
          h('button', { type: 'button', class: 'rm', 'aria-label': 'Remove ' + keyText, onclick: () => { map.entries.splice(map.entries.indexOf(entry), 1); draw(); refreshStatus(); } }, '×')));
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
  function nodeEditor(type, value, get, set, datalistId, labeler) {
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
      if (isScalarType(et)) return chipList(value, et, datalistId, labeler);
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
    if (type.name === 'MapProperty') return mapTable(value, type.inner[0], type.inner[1], datalistId, labeler);
    return h('span', { class: 'raw' }, 'Not editable here');
  }

  function structEditor(struct) {
    const wrap = h('div', { class: 'nested' });
    for (const p of struct.props) wrap.append(propField(p, false));
    return wrap;
  }

  // ------------------------------------------------------------ card grids (drinks, cards, endings)
  function artBox(icon, glyph) {
    return h('div', { class: 'art' }, icon ? iconImg(icon) : h('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph || '?'));
  }
  function drinkGrid(list) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const grid = h('div', { class: 'cards' });
      for (const id of Object.keys(DRINKS).map(Number)) {
        const [name, icon, abv, how] = DRINKS[id];
        const on = list.items.includes(id);
        const sid = 'f' + (++uid);
        grid.append(h('div', { class: 'card ' + (on ? 'on' : 'off'), 'data-id': id },
          artBox(icon, name[0]),
          h('h4', {}, name),
          h('span', { class: 'meta' }, 'ABV ' + abv),
          h('span', { class: 'meta dim' }, how),
          ROUND_ONLY.has(id) ? h('span', { class: 'badge recalc', title: 'This drink comes from a rule during the round. Switching it on here does not add it to your rounds.' }, 'Round rule only') : null,
          h('label', { class: 'switchrow', for: sid },
            h('input', { type: 'checkbox', class: 'switch', id: sid, checked: on, onchange: e => {
              if (e.target.checked) { if (!list.items.includes(id)) list.items.push(id); }
              else list.items = list.items.filter(x => x !== id);
              draw(); refreshStatus(); fxPop(wrap.querySelector('[data-id="' + id + '"]'));
            } }), on ? 'Unlocked' : 'Locked')));
      }
      wrap.append(grid);
      const unknown = list.items.filter(x => !(x in DRINKS));
      if (unknown.length) wrap.append(h('p', { class: 'raw extra' }, 'Drink IDs this editor does not know yet (kept as they are): ' + unknown.join(', ')));
    };
    draw();
    return wrap;
  }

  function cardGrid(map, vt) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const grid = h('div', { class: 'cards' });
      const ids = [...new Set(Object.keys(CARDS).map(Number).concat(map.entries.map(e => e[0])))];
      for (const id of ids) {
        const c = CARDS[id];
        const entry = map.entries.find(e => e[0] === id);
        const val = entry ? entry[1] : null;
        const setVal = (v) => {
          if (v === null) map.entries = map.entries.filter(e => e[0] !== id);
          else if (entry) entry[1] = v; else map.entries.push([id, v]);
          draw(); refreshStatus(); fxPop(wrap.querySelector('[data-id="' + id + '"]'));
        };
        let control;
        if (val === null || (val >= 0 && val <= 3)) {
          control = h('div', { class: 'levels', role: 'group', 'aria-label': (c ? c[0] : 'Card ' + id) + ' level' },
            LEVELS.map((lv, i) => h('button', { type: 'button', title: lv, 'aria-label': lv, 'aria-pressed': String(val === i), onclick: () => setVal(val === i ? null : i) }, LEVEL_BTN[i])));
        } else {
          control = scalarInput(vt, () => entry[1], v => { entry[1] = v; }, 'f' + (++uid));
        }
        grid.append(h('div', { class: 'card ' + (val === null ? 'off' : 'on'), 'data-id': id },
          artBox(c ? c[1] : null, '#'),
          h('h4', {}, c ? c[0] : 'Card #' + id),
          h('span', { class: 'meta' }, val === null ? 'Not in save' : (val >= 0 && val <= 3 ? LEVELS[val] : 'Rank ' + val)),
          c ? h('span', { class: 'meta dim' }, 'Levels from ' + c[2]) : null,
          control));
      }
      wrap.append(grid, h('p', { class: 'hint' }, 'Click the active level again to remove the card from this list.'));
    };
    draw();
    return wrap;
  }

  function endingGrid(list) {
    const wrap = h('div');
    const draw = () => {
      wrap.replaceChildren();
      const grid = h('div', { class: 'cards' });
      for (const id of Object.keys(ENDINGS).map(Number)) {
        const [name, type, cls] = ENDINGS[id];
        const on = list.items.includes(id);
        const sid = 'f' + (++uid);
        grid.append(h('div', { class: 'card ending ' + (on ? 'on' : 'off'), 'data-id': id },
          h('span', { class: 'num' }, String(id).padStart(2, '0')),
          h('span', { class: 'ending-type ' + cls }, type),
          h('h4', {}, name),
          h('label', { class: 'switchrow', for: sid },
            h('input', { type: 'checkbox', class: 'switch', id: sid, checked: on, onchange: e => {
              if (e.target.checked) { if (!list.items.includes(id)) list.items.push(id); }
              else list.items = list.items.filter(x => x !== id);
              draw(); refreshStatus(); fxPop(wrap.querySelector('[data-id="' + id + '"]'));
            } }), on ? 'Seen' : 'Not seen')));
      }
      wrap.append(grid);
      const unknown = list.items.filter(x => !(x in ENDINGS));
      if (unknown.length) wrap.append(h('p', { class: 'raw extra' }, 'Ending IDs this editor does not know yet (kept as they are): ' + unknown.join(', ')));
    };
    draw();
    return wrap;
  }
  function difficultySelect(p) {
    const opts = ['EBCS_Difficulty::Normal', 'EBCS_Difficulty::Hard'];
    if (!opts.includes(p.value)) opts.push(p.value);
    return h('select', { class: 'select', onchange: e => { p.value = e.target.value; refreshStatus(); } },
      opts.map(o => h('option', { value: o, selected: o === p.value }, o.split('::').pop())));
  }
  const CUSTOM = {
    Difficulty: (p) => p.type.name === 'EnumProperty' && typeof p.value === 'string' ? difficultySelect(p) : null,
    UnlockedDrinkIDs: (p) => p.type.inner[0].name === 'IntProperty' ? drinkGrid(p.value) : null,
    SkillItemRanks: (p) => p.type.inner[0].name === 'IntProperty' && p.type.inner[1].name === 'IntProperty' ? cardGrid(p.value, p.type.inner[1]) : null,
    AchievedEndingIDs: (p) => p.type.inner[0].name === 'IntProperty' ? endingGrid(p.value) : null,
  };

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
      const body = [h('label', { class: 'toggle', for: id }, scalarInput(p.type, get, set, id), h('span', {}, label)), h('span', { class: 'key' }, p.name)];
      field.append(top && FIELD_ICONS[p.name] ? h('div', { class: 'field-head' }, iconImg(FIELD_ICONS[p.name], 'icon'), h('div', {}, body)) : h('div', {}, body));
    } else {
      const id = 'f' + (++uid);
      const customEd = top && CUSTOM[p.name] ? CUSTOM[p.name](p) : null;
      const ed = customEd || (isScalarType(p.type) ? scalarInput(p.type, get, set, id) : nodeEditor(p.type, p.value, get, set, datalistFor(p.name), top ? LABELERS[p.name] : null));
      const title = h('div', {}, isScalarType(p.type) ? h('label', { for: id }, label) : h('span', { class: 'label' }, label), h('span', { class: 'key' }, p.name));
      field.append(top && FIELD_ICONS[p.name] ? h('div', { class: 'field-head' }, iconImg(FIELD_ICONS[p.name], 'icon'), title) : title, ed);
    }
    if (hint) field.append(h('p', { class: 'hint' }, hint));
    if (meta && meta[3]) field.append(h('span', { class: 'badge ' + meta[3] }, meta[3] === 'works' ? 'Tested: works' : 'Recalculated by the game'));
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
    SOUL_SUGGESTIONS.forEach(x => sets.souls.add(x));
    Object.keys(KEY_ITEMS).forEach(x => sets.keys.add(x));
    return sets;
  }
  function datalistFor(name) {
    if (/Soul/.test(name)) return 'dl-souls';
    if (/KeyItem/.test(name)) return 'dl-keys';
    if (/TipIDs/.test(name)) return 'dl-notes';
    if (/Painting/.test(name)) return 'dl-paintings';
    return undefined;
  }

  // ------------------------------------------------------------ quick actions
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    const a = A(); if (a) a({ targets: t, translateY: [30, 0], opacity: [0, 1], duration: 500, easing: 'easeOutBack' });
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200);
  }
  function quickActions() {
    const find = n => state.save.root.props.find(p => p.name === n);
    const intOk = p => p && p.type.name === 'IntProperty';
    const arrInt = p => p && p.type.name === 'ArrayProperty' && p.type.inner[0].name === 'IntProperty' && p.value && p.value.items;
    const arrName = p => p && p.type.name === 'ArrayProperty' && p.type.inner[0].name === 'NameProperty' && p.value && p.value.items;
    const mapIntInt = p => p && p.type.name === 'MapProperty' && p.type.inner[0].name === 'IntProperty' && p.type.inner[1].name === 'IntProperty' && p.value && p.value.entries;
    const mapNameInt = p => p && p.type.name === 'MapProperty' && p.type.inner[0].name === 'NameProperty' && p.value && p.value.entries;
    const acts = [];
    const coins = find('Coins');
    if (intOk(coins)) acts.push(['flatBroke', 'Set coins to 9,999', 'Coins apply as soon as you load.', () => { coins.value = 9999; return 'Coins set to 9,999'; }, '.field[data-prop="Coins"]']);
    const drinks = find('UnlockedDrinkIDs');
    if (arrInt(drinks)) acts.push(['mammotreau', 'Unlock all regular drinks', 'Adds the 9 drinks you can unlock. Water, Hellspirytus and Astaquila only come from rules during a round, so they are left out.', () => {
      let n = 0; for (const id of Object.keys(DRINKS).map(Number)) if (!ROUND_ONLY.has(id) && !drinks.value.items.includes(id)) { drinks.value.items.push(id); n++; }
      return n ? n + ' drinks unlocked' : 'You already had every regular drink'; }, '#sec-drinks .cards']);
    const souls = find('AcquiredSoulCounts');
    if (mapNameInt(souls)) acts.push(['flatBroke', 'Get every soul', 'Adds the missing ones, one of each. Heads-up: holding Cursed Souls I to III makes the Level 3 door lead to I\'m In.', () => {
      let n = 0; for (const id of Object.keys(SOULS)) if (!souls.value.entries.some(e => e[0] === id)) { souls.value.entries.push([id, 1]); n++; }
      return n ? n + ' souls added' : 'You already had every soul'; }, '.field[data-prop="AcquiredSoulCounts"]']);
    const ranks = find('SkillItemRanks'), seen = find('SeenSkillRanks');
    if (mapIntInt(ranks)) acts.push(['deception', 'All cards to MAX', 'Sets the 10 Drunken Deception cards to MAX.', () => {
      for (const m of [ranks, seen]) {
        if (!mapIntInt(m)) continue;
        for (const id of Object.keys(CARDS).map(Number)) { const e = m.value.entries.find(x => x[0] === id); if (e) e[1] = 3; else m.value.entries.push([id, 3]); }
      }
      return 'All 10 cards set to MAX'; }, '#sec-cards .cards']);
    const owned = find('OwnedKeyItemIDs'), ever = find('EverAcquiredKeyItemIDs');
    if (arrName(owned)) acts.push(['delirium', 'Get all 3 key items', 'Silver Key, Golden Key and Goddess Fragment.', () => {
      let n = 0; for (const p of [owned, ever]) if (arrName(p)) for (const k of Object.keys(KEY_ITEMS)) if (!p.value.items.includes(k)) { p.value.items.push(k); if (p === owned) n++; }
      return n ? n + ' key items added' : 'You already had every key item'; }, '.field[data-prop="OwnedKeyItemIDs"]']);
    const ends = find('AchievedEndingIDs');
    if (arrInt(ends)) acts.push(['badBuzz', 'Mark all endings seen', 'Fills the in-game ending list. Steam achievements are not affected.', () => {
      let n = 0; for (const id of Object.keys(ENDINGS).map(Number)) if (!ends.value.items.includes(id)) { ends.value.items.push(id); n++; }
      return n ? n + ' endings marked' : 'Every ending was already marked'; }, '#sec-endings .cards']);
    if (!acts.length) return null;
    return h('section', { class: 'group quick', id: 'sec-quick', 'aria-labelledby': 'g-quick' },
      h('div', { class: 'ghead' }, iconImg('ninetyNine', 'icon'),
        h('div', {}, h('span', { class: 'tag' }, 'One click'), h('h3', { id: 'g-quick' }, 'Quick actions'),
          h('p', {}, 'Common edits in one click. Nothing is saved until you download, and "Discard changes" undoes everything.'))),
      h('div', { class: 'qa-grid' }, acts.map(([icon, label, sub, fn, target]) =>
        h('button', { type: 'button', class: 'qa', onclick: () => {
          const msg = fn(); const y = scrollY; render(); scrollTo(0, y); toast(msg);
          const el = target && $(target);
          jumpTo(el, () => fxPop(el ? el.querySelectorAll('.card.on, .kv-row, .chip') : []));
        } },
          iconImg(icon), h('span', {}, h('b', {}, label), h('small', {}, sub))))));
  }

  // ------------------------------------------------------------ change list
  function describeChange(name) {
    const p = state.save.root.props.find(x => x.name === name);
    let before;
    try { before = JSON.parse(state.original.get(name), reviver); } catch { before = null; }
    const label = FIELDS[name] ? FIELDS[name][1] : name;
    if (!p || !before) return label;
    const a = before.value, b = p.value;
    const fmt = (v, lab) => { const i = lab && lab(v); return i ? i.name : String(typeof v === 'object' && v ? (v.name ?? '…') : v); };
    if (typeof a !== 'object' || a === null) return label + ': ' + String(a) + ' → ' + String(b);
    const lab = LABELERS[name];
    if (a.items && b.items) {
      const add = b.items.filter(x => !a.items.includes(x)), del = a.items.filter(x => !b.items.includes(x));
      return label + ': ' + [add.length ? '+' + add.map(x => fmt(x, lab)).join(', +') : '', del.length ? '−' + del.map(x => fmt(x, lab)).join(', −') : ''].filter(Boolean).join('  ') || label;
    }
    if (a.entries && b.entries) {
      const parts = [];
      for (const [k, v] of b.entries) { const o = a.entries.find(e => e[0] === k); if (!o) parts.push('+' + fmt(k, lab)); else if (snap(o[1]) !== snap(v)) parts.push(fmt(k, lab) + ' ' + snap(o[1]) + '→' + snap(v)); }
      for (const [k] of a.entries) if (!b.entries.some(e => e[0] === k)) parts.push('−' + fmt(k, lab));
      const more = parts.length > 6 ? ' and ' + (parts.length - 6) + ' more' : '';
      return label + ': ' + parts.slice(0, 6).join(', ') + more;
    }
    return label;
  }

  // ------------------------------------------------------------ tally (hero numbers)
  function drawTally() {
    const t = $('#tally');
    let cells;
    const find = n => state && state.save.root.props.find(p => p.name === n);
    if (state && find('Coins')) {
      const val = n => { const p = find(n); return p && typeof p.value === 'number' ? p.value : '?'; };
      const len = n => { const p = find(n); return p && p.value && (p.value.items || p.value.entries) ? (p.value.items || p.value.entries).length : 0; };
      cells = [[val('PlayerLevel'), 'Player lv'], [val('GameLevel'), 'LEVEL'], [val('Coins'), 'Coins'],
        [len('AcquiredSoulCounts'), 'Souls'], [len('UnlockedDrinkIDs') + '/12', 'Drinks'], [len('AchievedEndingIDs') + '/11', 'Endings']];
    } else {
      cells = [['54', 'Souls'], ['12', 'Drinks'], ['10', 'Cards'], ['11', 'Endings'], ['0', 'Uploads'], ['100%', 'In browser']];
    }
    const prev = drawTally.prev || {};
    const next = {};
    t.replaceChildren(...cells.map(([v, l]) => {
      const dd = h('dd', {}, String(v));
      const m = String(v).match(/^(-?\d+)(.*)$/);
      next[l] = m ? +m[1] : null;
      const a = A();
      if (a && m && prev[l] != null && prev[l] !== +m[1]) {
        const o = { n: prev[l] };
        a({ targets: o, n: +m[1], round: 1, duration: 900, easing: 'easeOutExpo', update: () => { dd.textContent = o.n + m[2]; } });
        a({ targets: dd, scale: [1.25, 1], color: ['#ff86bd', '#ffffff'], duration: 900, easing: 'easeOutExpo' });
      }
      return h('div', {}, dd, h('dt', {}, l));
    }));
    drawTally.prev = next;
  }

  // ------------------------------------------------------------ render
  function render() {
    $('#drop').hidden = true;
    $('#scenes').hidden = true;
    $('#editor').hidden = false;
    $('#fname').textContent = state.name;
    const root = $('#groups');
    root.replaceChildren();

    const names = collectNames();
    for (const [k, set] of Object.entries(names)) {
      const lab = k === 'souls' ? soulInfo : k === 'keys' ? keyInfo : null;
      root.append(h('datalist', { id: 'dl-' + k }, [...set].map(v => { const i = lab && lab(v); return h('option', { value: v, label: i ? i.name : null }); })));
    }

    const nav = [];
    const byGroup = new Map(GROUPS.map(g => [g.id, []]));
    for (const p of state.save.root.props) {
      const g = FIELDS[p.name] ? FIELDS[p.name][0] : 'other';
      byGroup.get(g).push(p);
    }
    const qa = quickActions();
    if (qa) { root.append(qa); nav.push(h('a', { href: '#sec-quick' }, 'Quick')); }
    root.append(h('div', { class: 'intermission' }, sticker('happy', 'big', 'Cheers, Darling.')));
    for (const g of GROUPS) {
      const props = byGroup.get(g.id);
      if (!props.length) continue;
      // keep catalogue order for known fields
      props.sort((a, b) => (Object.keys(FIELDS).indexOf(a.name) + 1 || 999) - (Object.keys(FIELDS).indexOf(b.name) + 1 || 999));
      const grid = h('div', { class: 'grid' }, props.map(p => propField(p, true)));
      root.append(h('section', { class: 'group', id: 'sec-' + g.id, 'aria-labelledby': 'g-' + g.id },
        h('div', { class: 'ghead' + (g.art ? ' has-art' : '') },
          g.clip ? clip(g.clip, 'gart') : g.art ? h('img', { class: 'gart', src: shot(SHOTS[g.art]), alt: '', loading: 'lazy', decoding: 'async', onerror: (e) => e.target.remove() }) : null,
          iconImg(g.icon, 'icon'),
          h('div', {}, h('span', { class: 'tag' }, g.tag), h('h3', { id: 'g-' + g.id }, g.title), g.desc ? h('p', {}, g.desc) : null),
          g.sticker ? sticker(g.sticker, 'ghead-sticker') : null),
        grid));
      nav.push(h('a', { href: '#sec-' + g.id }, ({ souls: 'Souls', notes: 'Notes', run: 'Run', other: 'Other' })[g.id] || g.title));
    }
    $('#nav').replaceChildren(...nav);
    drawTally();
    refreshStatus();
  }

  function download(bytes, name, mime) {
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ------------------------------------------------------------ wiring
  // hero art and brand icon from Steam
  document.documentElement.style.setProperty('--page-bg', 'url("' + PAGE_BG + '")');
  const heroShot = $('#heroShot');
  heroShot.style.backgroundImage = 'url("' + shot(SHOTS.bar, '1920x1080') + '")';
  heroShot.append(h('img', { src: shot(SHOTS.bar, '1920x1080'), alt: '', decoding: 'async' }));
  $('.hero').append(sticker('celebrate', 'hero-sticker'));
  $('#drop').append(sticker('sip', 'drop-sticker'));
  $('footer').prepend(sticker('cheers', 'footer-sticker', 'See you next round, Darling.'));
  fxIn([...document.querySelectorAll('.hero-in > *')], 200);
  $('#brandIcon').src = iconUrl('pukey');
  drawTally();

  const drop = $('#drop'), file = $('#file');
  drop.addEventListener('click', e => { if (!e.target.closest('.where')) file.click(); });
  drop.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === drop) { e.preventDefault(); file.click(); } });
  $('#pick').addEventListener('click', e => { e.stopPropagation(); if (state && changedProps().length && !confirm('Discard your changes and open another file?')) return; file.click(); });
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
    state = null; $('#editor').hidden = true; $('#drop').hidden = false; $('#scenes').hidden = false; $('#nav').replaceChildren(); drawTally(); file.click();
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
