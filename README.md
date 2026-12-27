# Moonlit for Zen Browser

A skin for Zen Browser's own frame (tab strip, address bar, menus, settings pages) in night blue, gold and ivory, with a painted night behind it: a still lake with a crescent moon, a blossom branch, far hills, water lilies, northern light, stars and an occasional shooting star. The new tab page shows the whole view. Websites themselves are not restyled.

![Zen's new tab page with the Moonlit skin: a lake at night with moon, blossom and water lilies](docs/screenshot.png)

The new tab page with the skin on.

## What you need

- Zen Browser on Linux. The install script uses `bash` and `python3` and looks for Zen's profile in `~/.config/zen`. I tried it on one Linux setup only; it is untested elsewhere.
- Optional: the fonts Manrope and Cormorant installed on your system (both free, SIL Open Font License).
- Optional: the **Transparent Zen** mod/extension, if you want supported sites to show the sky through. The skin works without it.

## Install

Close Zen first, then:

```bash
git clone https://github.com/akiranai/zen-moonlit
cd zen-moonlit
./install.sh
```

Options: `--solid-pages` (web pages are never see-through) and `--follow-selene` (see Known limits).

The script changes your Zen profile, so read this list:

- It writes `chrome/userChrome.css` and `chrome/userContent.css` that load this skin, and adds a link `chrome/moonlit` to this folder's `theme/`. Keep the folder where it is.
- It removes `chrome/utils/` (an old style loader, if you had one) and switches off the "Transparent Zen" add-on inside Zen.
- It edits `user.js`: it turns on custom style files, turns off window transparency (so the window is always solid), sets the accent colour to `#E3B866`, and sets page transparency (on, or off with `--solid-pages`).
- Everything it replaces is first copied to `chrome/.moonlit-backup/` in the profile, with the old values of those settings.

Update: `git pull`, then restart Zen.

## Remove

Close Zen, then run `./uninstall.sh`. It removes the skin and puts back the files and settings from the backup. To test without removing anything, start Zen in Troubleshoot Mode (menu > Help), which ignores all skins.

## Known limits

- The scene moves only while the Zen window is in front, and not at all with the system's reduced-motion setting. It costs a few percent of one processor core while moving.
- A Zen update can rename parts of the browser frame. Then some area may show Zen's plain grey or text may be hard to read. The window stays solid and the browser keeps working. Run `git pull`, restart, or run `./uninstall.sh`.
- The scene is drawn into pictures and animated with plain CSS, because skins cannot run scripts reliably.
- Optional: if you use the Selene desktop shell (https://github.com/akiranai/Selene), `--follow-selene` makes the colours follow its palette file `~/.config/selene/palette.css`, and the pictures too if `~/.config/selene/night/night.css` exists (run the install again after Selene has made it).

## What is in here

- `theme/chrome.css`: the browser frame. `theme/content.css`: Zen's own pages.
- `theme/night/`: the painted pictures, one for each thing in the scene. Another `night.css` that sets the same `--night-...` variables replaces them.
- `theme/sky/`: the stars. Made by `node tools/bake-sky.mjs theme/sky` (needs `chromium`).
- `tools/`: the sky drawing script and helper scripts for checking a running browser.

## Licence

MIT, see `LICENSE`.
