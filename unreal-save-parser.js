(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.UnrealSaveParser = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";

  class BinaryReader {
    constructor(input) {
      const bytes = input instanceof Uint8Array
        ? input
        : input instanceof ArrayBuffer
          ? new Uint8Array(input)
          : null;
      if (!bytes) throw new TypeError("Input must be a Uint8Array or ArrayBuffer.");
      this.bytes = bytes;
      this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      this.offset = 0;
    }

    require(length) {
      if (!Number.isSafeInteger(length) || length < 0 || this.offset + length > this.bytes.length) {
        throw new Error("Unreal save header is truncated or contains an invalid length.");
      }
    }

    int32() {
      this.require(4);
      const value = this.view.getInt32(this.offset, true);
      this.offset += 4;
      return value;
    }

    uint16() {
      this.require(2);
      const value = this.view.getUint16(this.offset, true);
      this.offset += 2;
      return value;
    }

    uint32() {
      this.require(4);
      const value = this.view.getUint32(this.offset, true);
      this.offset += 4;
      return value;
    }

    string() {
      const length = this.int32();
      if (length === 0) return "";
      if (Math.abs(length) > 1024 * 1024) throw new Error("Unreal string is too large.");
      if (length > 0) {
        this.require(length);
        const bytes = this.bytes.subarray(this.offset, this.offset + length);
        this.offset += length;
        const value = new TextDecoder("utf-8").decode(bytes);
        return value.endsWith("\0") ? value.slice(0, -1) : value;
      }

      const byteLength = -length * 2;
      this.require(byteLength);
      const value = new TextDecoder("utf-16le").decode(this.bytes.subarray(this.offset, this.offset + byteLength));
      this.offset += byteLength;
      return value.endsWith("\0") ? value.slice(0, -1) : value;
    }
  }

  function parseUnrealSaveHeader(input) {
    const reader = new BinaryReader(input);
    reader.require(4);
    const magic = String.fromCharCode(...reader.bytes.subarray(0, 4));
    if (magic !== "GVAS") throw new Error("Not an Unreal SaveGame file: missing GVAS signature.");
    reader.offset = 4;

    const saveGameVersion = reader.int32();
    if (saveGameVersion < 1) {
      throw new Error("Unsupported or invalid Unreal SaveGame version.");
    }

    const result = { magic, saveGameVersion };
    result.packageFileUE4Version = reader.int32();
    if (saveGameVersion >= 3 && saveGameVersion !== 34) {
      result.packageFileUE5Version = reader.int32();
    }

    result.engineVersion = {
      major: reader.uint16(),
      minor: reader.uint16(),
      patch: reader.uint16(),
      changelist: reader.uint32(),
      branch: reader.string()
    };

    if (result.engineVersion.major > 4
      || (result.engineVersion.major === 4 && result.engineVersion.minor >= 12)) {
      result.customVersionFormat = reader.int32();
      const customVersionCount = reader.int32();
      if (customVersionCount < 0 || customVersionCount > 10000) {
        throw new Error("Invalid Unreal custom version count.");
      }
      const customVersionsByteLength = customVersionCount * 20;
      reader.require(customVersionsByteLength);
      reader.offset += customVersionsByteLength;
      result.customVersionCount = customVersionCount;
    }

    result.saveGameClassName = reader.string();
    result.payloadOffset = reader.offset;
    result.payloadLength = reader.bytes.length - reader.offset;
    return result;
  }

  return { parseUnrealSaveHeader };
});
