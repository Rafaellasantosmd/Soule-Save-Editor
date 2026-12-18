# Soule Save Editor

A free, open-source save editor for **PUKEY GODDESS SHOT TRICK** (also released as **Drunken Goddess Reflux**). It runs entirely in your browser: your save file is never uploaded anywhere.

**Use it here:** https://rafaellasantosmd.github.io/Soule-Save-Editor/

## What you can edit

- Player level, XP, coins, LP, LEVEL, max alcohol and the permanent alcohol bonus
- **Souls** you own and how many of each, by name (Wrathful Soul I, Golden Soul...) with the matching drink icon
- **Key items**: Golden Key, Silver Key, Goddess Fragment
- **Drinks**: all 12 bottles of Hell's liquor, switch each one on or off (Water, Hellspirytus and Astaquila only come from rules during a round, so editing them does nothing)
- **Cards**: Drunken Deception card levels (Lv. 1 to MAX) with one click
- **Endings**: all 11 endings as a checklist
- **Quick actions**: 9,999 coins, all drinks, every soul, all cards to MAX, all key items, all endings, one click each
- "Your tab": a receipt of every change before you download; click a line to jump to that field
- Hints on which fields the game recalculates, from real in-game tests
- Smooth animations with [anime.js](https://animejs.com) (turned off if your system asks for reduced motion)
- Notes, paintings, tutorial flags and the bar exploration state of your current run
- `ChallengeData.sav` (challenge mode, including difficulty) and `SystemData.sav` too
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

- Drink IDs (10 to 120) and the 54 soul IDs come from the game's own data assets; soul names are matched to the wiki's 54 names by elimination. Card IDs (1 to 10) and ending IDs (1 to 11) follow the in-game order listed by the community wikis and match real saves, but they are not confirmed by the developers. Corrections are welcome.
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

## Credits

- Art and achievement icons belong to Alliance Arts and WHO YOU. They are not stored in this repo: the page loads them straight from Steam.
- Background and screenshots are the official Steam store images.
- Femme's animated sprites are the game's own animations, shared by [@jordan1oi](https://x.com/jordan1oi/status/2130624706676220176); the white background was removed for this site (`img/`).
- The full lists of soul, drink, card and key item IDs come from [XRozennX/pukey-goddess-shot-trick-trainer](https://github.com/XRozennX/pukey-goddess-shot-trick-trainer) (MIT), read from the game's own data assets.
- In-game test notes (coins apply at once, XP applies after a showdown, max alcohol is recalculated) come from [DelayNooMore/pukey-goddess-save-editor](https://github.com/DelayNooMore/pukey-goddess-save-editor).
- Names of souls, drinks, cards and endings come from the community wikis ([pukeygoddess.wiki](https://pukeygoddess.wiki), [wikily.gg](https://wikily.gg/drunken-goddess-reflux), [NiaMeowDB](https://meowdb.com/db/drunken-goddess-reflux)). Soul names marked with `?` in the editor are best guesses from the ID.

## Disclaimer

Unofficial fan tool. Not affiliated with WHO YOU or Alliance Arts. Use at your own risk.

## License

MIT
