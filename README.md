# Moonlit for Zen Browser

A skin for Zen Browser's own frame (tab strip, address bar, menus, settings) in night blue, gold and ivory. The frame is dark glass: your desktop shines through it softly, and a quiet northern light moves behind the tabs. The light around the chosen tab glides along when you change tabs. With nothing open, the northern light fills the whole window. Websites themselves are not restyled and stay solid.

![Zen Browser with the Moonlit skin: a dark tab strip with a northern light behind the tabs, next to a web page](docs/screenshot.webp)

![The same window with nothing open: the northern light fills it](docs/empty.webp)

## What you need

- Zen Browser on Linux. The install script uses `bash` and `python3` and looks for Zen's profile in `~/.config/zen`. I tried it with one Zen version (based on Firefox 162) on one Linux setup only; it is untested elsewhere.
- For the soft look of the glass: a desktop that blurs what lies behind see-through windows (Hyprland can, for example). Without that, the frame is simply a dark, slightly see-through colour.
- Optional: the fonts Manrope and Cormorant installed on your system (both free, SIL Open Font License).

## Install

Close Zen first, then:

```bash
git clone https://github.com/akiranai/zen-moonlit
cd zen-moonlit
./install.sh
```

Options: `--solid-pages` (the new tab page is a solid picture of the night instead of glass) and `--follow-selene` (see Known limits).

The script changes your Zen profile, so read this list:

- It writes `chrome/userChrome.css` and `chrome/userContent.css` that load this skin, and adds a link `chrome/moonlit` to this folder's `theme/`. Keep the folder where it is.
- It removes `chrome/utils/` (an old style loader, if you had one) and switches off the "Transparent Zen" mod inside Zen.
- It edits `user.js`: it turns on custom style files and window transparency (for the glass), sets the accent colour to `#E3B866`, and sets page transparency (on, or off with `--solid-pages`). Pages that make themselves see-through lie on a solid night-blue card.
- Everything it replaces is first copied to `chrome/.moonlit-backup/` in the profile, with the old values of those settings.

Update: `git pull`, then restart Zen. After an update from a version with the painted lake, run `./install.sh` once more, because the glass needs a setting that was off before.

## Remove

Close Zen, then run `./uninstall.sh`. It removes the skin and puts back the files and settings from the backup; what you added to `user.js` or to Zen's mods in the meantime stays. To test without removing anything, start Zen in Troubleshoot Mode (menu > Help), which ignores all skins.

## Known limits

- The light moves only while the Zen window is in front. Otherwise, and with the system's reduced-motion setting, it is a still picture. While it moves it cost about 7 % of one processor core here with a page open and about 15 % with an empty window (144 Hz screen); behind another window it costs nothing.
- The light glides between tabs of one part of the list (pinned tabs, normal tabs, the inside of a folder). Between two parts, and next to folders, it fades out here and in there.
- A Zen update can rename parts of the browser frame. Then some area may show Zen's plain grey or text may be hard to read. The browser keeps working. Run `git pull`, restart, or run `./uninstall.sh`.
- Optional: if you use the Selene desktop shell (https://github.com/akiranai/Selene), `--follow-selene` makes the colours follow its palette file `~/.config/selene/palette.css`, the northern light included.

## What is in here

- `theme/chrome.css`: the browser frame and Zen's other windows. `theme/content.css`: Zen's own pages.
- `theme/light/`: the northern light, as two short films that repeat without a seam and a still picture of each.
- `tools/light/`: the program that drew them. `tools/zendev.py`: a helper for looking into a running browser.

## Licence

MIT, see `LICENSE`.
