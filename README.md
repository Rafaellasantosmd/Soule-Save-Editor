# Soule Save Editor

A free, open-source save editor for **PUKEY GODDESS SHOT TRICK** (also released as **Drunken Goddess Reflux**). It runs entirely in your browser: your save file is never uploaded anywhere.

**Use it here:** https://rafaellasantosmd.github.io/Soule-Save-Editor/

## What you can edit

- Player level, XP, coins, LP, LEVEL, max alcohol and the permanent alcohol bonus
- Souls you own and how many of each
- Key items (gold key, silver key, goddess fragment...)
- Unlocked drinks, skill items and their ranks
- Endings achieved
- Notes, paintings and tutorial flags
- The bar exploration state of your current run
- Anything else in the save, through a generic editor and JSON export/import

## How to use

1. Close the game.
2. Open your save folder: press `Win` + `R`, paste `%USERPROFILE%\AppData\LocalLow\AllianceArts\PUKEY_GODDESS_SHOT_TRICK` and press Enter.
3. **Copy the whole folder somewhere safe.** This is your backup.
4. Open the editor and drop `GameData.sav` on it.
5. Change what you want and click **Download edited save**.
6. Replace the original `GameData.sav` with the downloaded one and launch the game.

### Steam Cloud

If the game loads your old progress, Steam Cloud put the old file back. Right-click the game in Steam, Properties, General, turn off Steam Cloud, replace the file again, launch once, then turn Steam Cloud back on.

## Known limits

- Drink, skill item and ending IDs are the game's internal numbers. Only add IDs you have seen in a real save, or the game may misbehave. If you map IDs to names, a pull request is very welcome.
- A game update can change the save format. The editor refuses to open any file it cannot write back byte-for-byte identical, so it will not silently corrupt a save, but always keep your backup.

## For developers

`gvas.js` is a standalone, dependency-free reader/writer for Unreal Engine **5.4+** GVAS saves (the new `PropertyTag` format with complete type names, `FPropertyTypeName`). Most existing GVAS libraries only handle the older UE4/UE5.0-5.3 format.

```js
const save = GVAS.parse(uint8array);
GVAS.find(save.root, 'Coins').value = 9999;
const bytes = GVAS.serialize(save);
```

Run the round-trip test with Node:

```sh
node tests/roundtrip.js path/to/GameData.sav
```

## Disclaimer

Unofficial fan tool. Not affiliated with WHO YOU or Alliance Arts. Use at your own risk.

## License

MIT
