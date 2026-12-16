# Soule Save Editor

A free, static browser tool for inspecting and editing JSON save data for **PUKEY GODDESS SHOT TRICK / Drunken Goddess Reflux**. It runs entirely on your device: saves are not uploaded or sent to a server.

## Use

Open `index.html` in a modern browser, choose a JSON save file, edit the available progress fields, then download the updated JSON. The editor keeps fields it does not recognize. The **Advanced save data** panel lets you edit the complete JSON document when a game uses different field names or stores additional progress.

The editor can also inspect the header of an Unreal `GVAS` save file, including the UE5 package version and engine version fields when present. Unreal save payloads are game-specific binary data; this project does not currently decode or rewrite native `.sav` payloads. Do not use the JSON download as a replacement for a native save file. Back up your original save before making changes.

## Standalone Unreal header parser

`unreal-save-parser.js` exports `parseUnrealSaveHeader(input)` for `Uint8Array` or `ArrayBuffer` input. It validates the `GVAS` signature and reads the versioned save header and class name, leaving the payload untouched. It can be used in a browser or loaded with `require()` in Node.js.

Run the parser tests with:

```sh
node --test
```

No dependencies, server, or build step are required.
