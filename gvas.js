/*
 * gvas.js - reader/writer for Unreal Engine 5.4+ GVAS save files
 * (the PropertyTag format with "complete type names", used by UE 5.8).
 *
 * Built for PUKEY GODDESS SHOT TRICK / Drunken Goddess Reflux, but generic:
 * any property the parser does not understand is kept as raw bytes, so an
 * unedited file always serializes back byte-for-byte identical.
 *
 * MIT license.
 */
(function (root) {
  'use strict';

  // Structs UE serializes natively (no tags). Sizes in bytes for UE5 (double precision).
  const NATIVE_STRUCTS = {
    DateTime: 8, Timespan: 8, Guid: 16, Color: 4, LinearColor: 16,
    IntPoint: 8, IntVector: 12, Vector2D: 16, Vector: 24, Vector4: 32,
    Rotator: 24, Quat: 32, Box: 49, Box2D: 33,
  };

  // ---------------------------------------------------------------- Reader
  class Reader {
    constructor(bytes, offset = 0, end = bytes.length) {
      this.b = bytes;
      this.dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      this.p = offset;
      this.end = end;
    }
    need(n) { if (this.p + n > this.end) throw new Error('Unexpected end of file at byte ' + this.p); }
    u8() { this.need(1); return this.b[this.p++]; }
    i8() { this.need(1); return this.dv.getInt8(this.p++); }
    u16() { this.need(2); const v = this.dv.getUint16(this.p, true); this.p += 2; return v; }
    i16() { this.need(2); const v = this.dv.getInt16(this.p, true); this.p += 2; return v; }
    u32() { this.need(4); const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
    i32() { this.need(4); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
    i64() { this.need(8); const v = this.dv.getBigInt64(this.p, true); this.p += 8; return v; }
    u64() { this.need(8); const v = this.dv.getBigUint64(this.p, true); this.p += 8; return v; }
    f32() { this.need(4); const v = this.dv.getFloat32(this.p, true); this.p += 4; return v; }
    f64() { this.need(8); const v = this.dv.getFloat64(this.p, true); this.p += 8; return v; }
    bytes(n) { this.need(n); const v = this.b.slice(this.p, this.p + n); this.p += n; return v; }
    fstr() {
      const len = this.i32();
      if (len === 0) return '';
      if (len > 0) {
        if (len > 1 << 24) throw new Error('Invalid string at byte ' + (this.p - 4));
        const raw = this.bytes(len);
        let s = '';
        for (let i = 0; i < len - 1; i++) s += String.fromCharCode(raw[i]);
        return s;
      }
      const n = -len;
      if (n > 1 << 24) throw new Error('Invalid string at byte ' + (this.p - 4));
      let s = '';
      for (let i = 0; i < n - 1; i++) s += String.fromCharCode(this.u16());
      this.u16();
      return s;
    }
  }

  // ---------------------------------------------------------------- Writer
  class Writer {
    constructor() { this.buf = new Uint8Array(4096); this.p = 0; }
    grow(n) {
      if (this.p + n <= this.buf.length) return;
      let cap = this.buf.length * 2;
      while (cap < this.p + n) cap *= 2;
      const nb = new Uint8Array(cap); nb.set(this.buf.subarray(0, this.p)); this.buf = nb;
    }
    dv() { return new DataView(this.buf.buffer); }
    u8(v) { this.grow(1); this.buf[this.p++] = v & 0xff; }
    i8(v) { this.grow(1); this.dv().setInt8(this.p++, v); }
    u16(v) { this.grow(2); this.dv().setUint16(this.p, v, true); this.p += 2; }
    i16(v) { this.grow(2); this.dv().setInt16(this.p, v, true); this.p += 2; }
    u32(v) { this.grow(4); this.dv().setUint32(this.p, v >>> 0, true); this.p += 4; }
    i32(v) { this.grow(4); this.dv().setInt32(this.p, v | 0, true); this.p += 4; }
    i64(v) { this.grow(8); this.dv().setBigInt64(this.p, BigInt(v), true); this.p += 8; }
    u64(v) { this.grow(8); this.dv().setBigUint64(this.p, BigInt(v), true); this.p += 8; }
    f32(v) { this.grow(4); this.dv().setFloat32(this.p, v, true); this.p += 4; }
    f64(v) { this.grow(8); this.dv().setFloat64(this.p, v, true); this.p += 8; }
    bytes(a) { this.grow(a.length); this.buf.set(a, this.p); this.p += a.length; }
    fstr(s) {
      if (s === '') { this.i32(0); return; }
      let ascii = true;
      for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 0x7f) { ascii = false; break; }
      if (ascii) {
        this.i32(s.length + 1);
        for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i));
        this.u8(0);
      } else {
        this.i32(-(s.length + 1));
        for (let i = 0; i < s.length; i++) this.u16(s.charCodeAt(i));
        this.u16(0);
      }
    }
    patchI32(at, v) { this.dv().setInt32(at, v | 0, true); }
    result() { return this.buf.slice(0, this.p); }
  }

  // ---------------------------------------------------------------- type names
  function readTypeName(r) {
    const name = r.fstr();
    const n = r.i32();
    if (n < 0 || n > 64) throw new Error('Invalid type name: ' + name);
    const inner = [];
    for (let i = 0; i < n; i++) inner.push(readTypeName(r));
    return { name, inner };
  }
  function writeTypeName(w, t) {
    w.fstr(t.name); w.i32(t.inner.length);
    for (const i of t.inner) writeTypeName(w, i);
  }
  function typeToString(t) {
    return t.inner.length ? t.name + '<' + t.inner.map(typeToString).join(', ') + '>' : t.name;
  }

  // ---------------------------------------------------------------- header
  function readHeader(r) {
    const h = {};
    const magic = String.fromCharCode(r.u8(), r.u8(), r.u8(), r.u8());
    if (magic !== 'GVAS') throw new Error('This is not an Unreal Engine save (no GVAS signature).');
    h.saveGameVersion = r.i32();
    h.ue4Version = r.i32();
    h.ue5Version = h.saveGameVersion >= 3 ? r.i32() : 0;
    h.engine = { major: r.u16(), minor: r.u16(), patch: r.u16(), changelist: r.u32(), branch: r.fstr() };
    h.customVersionFormat = r.i32();
    const n = r.i32();
    h.customVersions = [];
    for (let i = 0; i < n; i++) h.customVersions.push({ guid: r.bytes(16), version: r.i32() });
    h.className = r.fstr();
    return h;
  }

  // ---------------------------------------------------------------- properties
  // property node: { name, type, flags, arrayIndex?, guid?, value?, raw? }
  // tagged struct node: { kind:'tagged', props:[...] }

  function readTaggedProps(r, end) {
    const props = [];
    for (;;) {
      const name = r.fstr();
      if (name === 'None') break;
      const type = readTypeName(r);
      const size = r.i32();
      const flags = r.u8();
      const prop = { name, type, flags };
      if (flags & 0x01) prop.arrayIndex = r.i32();
      if (flags & 0x02) prop.guid = r.bytes(16);
      if (flags & 0x04) {
        // tag extensions: only "none" is supported
        const ext = r.u8();
        if (ext !== 0) throw new Error('Unsupported property extension in ' + name);
        prop.ext = ext;
      }
      const start = r.p;
      const stop = start + size;
      if (stop > (end ?? r.end)) throw new Error('Invalid size in property ' + name);
      if (type.name === 'BoolProperty') {
        prop.value = !!(flags & 0x10);
      } else {
        try {
          const sub = new Reader(r.b, start, stop);
          prop.value = readValue(sub, type, flags);
          if (sub.p !== stop) throw new Error((stop - sub.p) + ' bytes left over');
        } catch (e) {
          prop.raw = r.b.slice(start, stop);
          prop.rawReason = String(e.message || e);
          delete prop.value;
        }
      }
      r.p = stop;
      props.push(prop);
    }
    return { kind: 'tagged', props };
  }

  function readNativeStruct(r, sname, size) {
    switch (sname) {
      case 'DateTime': case 'Timespan': return { kind: 'native', struct: sname, ticks: r.i64() };
      case 'Guid': return { kind: 'native', struct: sname, bytes: r.bytes(16) };
      default: return { kind: 'native', struct: sname, bytes: r.bytes(size ?? NATIVE_STRUCTS[sname]) };
    }
  }
  function writeNativeStruct(w, v) {
    if (v.struct === 'DateTime' || v.struct === 'Timespan') w.i64(v.ticks);
    else w.bytes(v.bytes);
  }

  // top-level value (size known from the tag)
  function readValue(r, type, flags) {
    const t = type.name;
    if (t === 'StructProperty') {
      const sname = type.inner[0] ? type.inner[0].name : '';
      if (flags & 0x08) return readNativeStruct(r, sname, r.end - r.p);
      return readTaggedProps(r, r.end);
    }
    if (t === 'ArrayProperty' || t === 'SetProperty') {
      const elem = type.inner[0];
      const out = { kind: t === 'ArrayProperty' ? 'array' : 'set', items: [] };
      if (t === 'SetProperty') {
        const rem = r.i32(); out.removed = [];
        for (let i = 0; i < rem; i++) out.removed.push(readElem(r, elem));
      }
      const n = r.i32();
      for (let i = 0; i < n; i++) out.items.push(readElem(r, elem));
      return out;
    }
    if (t === 'MapProperty') {
      const kt = type.inner[0], vt = type.inner[1];
      const out = { kind: 'map', removed: [], entries: [] };
      const rem = r.i32();
      for (let i = 0; i < rem; i++) out.removed.push(readElem(r, kt));
      const n = r.i32();
      for (let i = 0; i < n; i++) { const k = readElem(r, kt); const v = readElem(r, vt); out.entries.push([k, v]); }
      return out;
    }
    if (t === 'ByteProperty') {
      const remaining = r.end - r.p;
      if (remaining === 1) return r.u8();
      return { kind: 'enumName', name: r.fstr() };
    }
    return readElem(r, type);
  }

  // value inside a container (no tag)
  function readElem(r, type) {
    switch (type.name) {
      case 'IntProperty': return r.i32();
      case 'Int8Property': return r.i8();
      case 'Int16Property': return r.i16();
      case 'Int64Property': return r.i64();
      case 'UInt16Property': return r.u16();
      case 'UInt32Property': return r.u32();
      case 'UInt64Property': return r.u64();
      case 'FloatProperty': return r.f32();
      case 'DoubleProperty': return r.f64();
      case 'BoolProperty': return !!r.u8();
      case 'StrProperty': case 'NameProperty': case 'EnumProperty':
      case 'ObjectProperty': case 'ClassProperty': case 'InterfaceProperty': case 'WeakObjectProperty':
        return r.fstr();
      case 'SoftObjectProperty': case 'SoftClassProperty':
        return { kind: 'softPath', a: r.fstr(), b: r.fstr(), c: r.fstr() };
      case 'ByteProperty': {
        const en = type.inner[0];
        if (en && en.name && en.name !== 'None') return { kind: 'enumName', name: r.fstr() };
        return r.u8();
      }
      case 'StructProperty': {
        const sname = type.inner[0] ? type.inner[0].name : '';
        if (sname in NATIVE_STRUCTS) return readNativeStruct(r, sname);
        return readTaggedProps(r, r.end);
      }
      default:
        throw new Error('Unsupported type inside container: ' + typeToString(type));
    }
  }

  function writeElem(w, type, v) {
    switch (type.name) {
      case 'IntProperty': return w.i32(v);
      case 'Int8Property': return w.i8(v);
      case 'Int16Property': return w.i16(v);
      case 'Int64Property': return w.i64(v);
      case 'UInt16Property': return w.u16(v);
      case 'UInt32Property': return w.u32(v);
      case 'UInt64Property': return w.u64(v);
      case 'FloatProperty': return w.f32(v);
      case 'DoubleProperty': return w.f64(v);
      case 'BoolProperty': return w.u8(v ? 1 : 0);
      case 'StrProperty': case 'NameProperty': case 'EnumProperty':
      case 'ObjectProperty': case 'ClassProperty': case 'InterfaceProperty': case 'WeakObjectProperty':
        return w.fstr(v);
      case 'SoftObjectProperty': case 'SoftClassProperty':
        w.fstr(v.a); w.fstr(v.b); w.fstr(v.c); return;
      case 'ByteProperty':
        if (typeof v === 'object') return w.fstr(v.name);
        return w.u8(v);
      case 'StructProperty':
        if (v.kind === 'native') return writeNativeStruct(w, v);
        return writeTaggedProps(w, v);
      default:
        throw new Error('Unsupported type: ' + typeToString(type));
    }
  }

  function writeValue(w, type, flags, v) {
    const t = type.name;
    if (t === 'StructProperty') {
      if (v.kind === 'native') return writeNativeStruct(w, v);
      return writeTaggedProps(w, v);
    }
    if (t === 'ArrayProperty' || t === 'SetProperty') {
      const elem = type.inner[0];
      if (t === 'SetProperty') { w.i32(v.removed.length); for (const x of v.removed) writeElem(w, elem, x); }
      w.i32(v.items.length);
      for (const x of v.items) writeElem(w, elem, x);
      return;
    }
    if (t === 'MapProperty') {
      const kt = type.inner[0], vt = type.inner[1];
      w.i32(v.removed.length); for (const x of v.removed) writeElem(w, kt, x);
      w.i32(v.entries.length);
      for (const [k, x] of v.entries) { writeElem(w, kt, k); writeElem(w, vt, x); }
      return;
    }
    if (t === 'ByteProperty') {
      if (typeof v === 'object') return w.fstr(v.name);
      return w.u8(v);
    }
    return writeElem(w, type, v);
  }

  function writeTaggedProps(w, struct) {
    for (const p of struct.props) {
      w.fstr(p.name);
      writeTypeName(w, p.type);
      const sizeAt = w.p; w.i32(0);
      let flags = p.flags;
      if (p.type.name === 'BoolProperty') flags = p.value ? (flags | 0x10) : (flags & ~0x10);
      w.u8(flags);
      if (flags & 0x01) w.i32(p.arrayIndex);
      if (flags & 0x02) w.bytes(p.guid);
      if (flags & 0x04) w.u8(p.ext || 0);
      const start = w.p;
      if (p.type.name !== 'BoolProperty') {
        if (p.raw) w.bytes(p.raw);
        else writeValue(w, p.type, flags, p.value);
      }
      w.patchI32(sizeAt, w.p - start);
    }
    w.fstr('None');
  }

  // ---------------------------------------------------------------- API
  function parse(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const r = new Reader(bytes);
    const header = readHeader(r);
    const headerBytes = bytes.slice(0, r.p);
    let control = null;
    if (header.ue5Version >= 1011) control = r.u8();
    if (header.ue5Version < 1012) {
      throw new Error('This save uses the old property format (UE ' + header.engine.major + '.' + header.engine.minor + '). This editor only supports UE 5.4 and newer.');
    }
    const root = readTaggedProps(r, bytes.length);
    const trailer = bytes.slice(r.p);
    return { header, headerBytes, control, root, trailer };
  }

  function serialize(save) {
    const w = new Writer();
    w.bytes(save.headerBytes);
    if (save.control !== null) w.u8(save.control);
    writeTaggedProps(w, save.root);
    w.bytes(save.trailer);
    return w.result();
  }

  // helpers
  const TICKS_UNIX_EPOCH = 621355968000000000n;
  function ticksToDate(ticks) { return new Date(Number((BigInt(ticks) - TICKS_UNIX_EPOCH) / 10000n)); }
  function dateToTicks(d) { return BigInt(d.getTime()) * 10000n + TICKS_UNIX_EPOCH; }

  function find(struct, name) { return struct.props.find(p => p.name === name); }

  const api = { parse, serialize, typeToString, ticksToDate, dateToTicks, find, NATIVE_STRUCTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GVAS = api;
})(typeof self !== 'undefined' ? self : this);
