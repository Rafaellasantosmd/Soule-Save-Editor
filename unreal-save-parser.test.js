"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseUnrealSaveHeader } = require("./unreal-save-parser.js");

function int32(value) {
  const bytes = Buffer.alloc(4);
  bytes.writeInt32LE(value);
  return bytes;
}

function uint16(value) {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
}

function fstring(value) {
  const bytes = Buffer.from(`${value}\0`, "utf8");
  return Buffer.concat([int32(bytes.length), bytes]);
}

function ue54Save() {
  return Buffer.concat([
    Buffer.from("GVAS"),
    int32(5),
    int32(522),
    int32(1000),
    uint16(5),
    uint16(4),
    uint16(0),
    int32(0),
    fstring("++UE5+Release-5.4"),
    int32(1),
    int32(0),
    fstring("Game.ProgressSave"),
    Buffer.from([1, 2, 3])
  ]);
}

function ue411Save() {
  return Buffer.concat([
    Buffer.from("GVAS"),
    int32(2),
    int32(522),
    uint16(4),
    uint16(11),
    uint16(0),
    int32(0),
    fstring("++UE4+Release-4.11"),
    fstring("Game.LegacySave")
  ]);
}

test("parses UE5.4 GVAS header and leaves payload offset intact", () => {
  const input = ue54Save();
  const result = parseUnrealSaveHeader(input);

  assert.equal(result.magic, "GVAS");
  assert.equal(result.saveGameVersion, 5);
  assert.equal(result.packageFileUE4Version, 522);
  assert.equal(result.packageFileUE5Version, 1000);
  assert.deepEqual(result.engineVersion, {
    major: 5,
    minor: 4,
    patch: 0,
    changelist: 0,
    branch: "++UE5+Release-5.4"
  });
  assert.equal(result.saveGameClassName, "Game.ProgressSave");
  assert.equal(result.payloadLength, 3);
  assert.deepEqual(input.subarray(result.payloadOffset), Buffer.from([1, 2, 3]));
});

test("parses a legacy UE4 header without UE5 or custom-version fields", () => {
  const result = parseUnrealSaveHeader(ue411Save());

  assert.equal(result.packageFileUE4Version, 522);
  assert.equal(result.packageFileUE5Version, undefined);
  assert.equal(result.engineVersion.major, 4);
  assert.equal(result.engineVersion.minor, 11);
  assert.equal(result.customVersionCount, undefined);
  assert.equal(result.saveGameClassName, "Game.LegacySave");
});

test("accepts ArrayBuffer input", () => {
  const bytes = ue54Save();
  const result = parseUnrealSaveHeader(bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ));
  assert.equal(result.packageFileUE5Version, 1000);
});

test("rejects a non-GVAS file", () => {
  assert.throws(() => parseUnrealSaveHeader(Buffer.from("nope")), /GVAS signature/);
});

test("rejects truncated headers", () => {
  assert.throws(() => parseUnrealSaveHeader(Buffer.from("GVAS")), /truncated/);
});
