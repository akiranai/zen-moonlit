#!/usr/bin/env bash
# Installs the Moonlit skin into Zen Browser. Close Zen first. Run again after `git pull` (only
# needed if this script changed; the style files are linked, so a restart of Zen is enough).
#   ./install.sh                  fixed Lunaris colours, pages may be see-through onto the sky
#   ./install.sh --follow-selene  colours follow Selene's palette (~/.config/selene/palette.css), and the pictures
#                                 too if Selene has made them (~/.config/selene/night/night.css)
#   ./install.sh --solid-pages    web pages are never see-through (the Transparent Zen extension then shows grey)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
follow=no; solid=no
for a in "$@"; do case "$a" in --follow-selene) follow=yes;; --solid-pages) solid=yes;; *) echo "Unknown option: $a"; exit 1;; esac; done
zen="${XDG_CONFIG_HOME:-$HOME/.config}/zen"
[ -f "$zen/profiles.ini" ] || { echo "Zen's profile folder was not found ($zen)."; exit 1; }
if [ -z "${MOONLIT_TEST:-}" ] && { pgrep -x zen-bin >/dev/null || pgrep -f "/zen-bin( |\$)" >/dev/null; }; then echo "Close Zen Browser first, then run this again."; exit 1; fi
rel="$(python3 - "$zen/profiles.ini" <<'PY'
import configparser, sys
c = configparser.RawConfigParser(); c.optionxform = str; c.read(sys.argv[1])
pick = next((c[s]["Default"] for s in c.sections() if s.startswith("Install") and "Default" in c[s]), None)
if not pick:
    pick = next((c[s]["Path"] for s in c.sections() if s.startswith("Profile") and c[s].get("Default") == "1"), None)
print(pick or "")
PY
)"
prof="$zen/$rel"
[ -n "$rel" ] && [ -d "$prof" ] || { echo "Could not tell which Zen profile is in use."; exit 1; }
chrome="$prof/chrome"; bak="$chrome/.moonlit-backup"
mkdir -p "$chrome"

# 1. Keep what was there, once: style files, the old loader, user.js, the add-on list, and the old values of the settings changed below.
if [ ! -d "$bak" ]; then
  mkdir -p "$bak"
  for f in userChrome.css userContent.css zen-themes.css utils; do [ -e "$chrome/$f" ] && command cp -a "$chrome/$f" "$bak/"; done
  [ -f "$prof/user.js" ] && command cp -a "$prof/user.js" "$bak/user.js"
  [ -f "$prof/zen-themes.json" ] && command cp -a "$prof/zen-themes.json" "$bak/zen-themes.json"
  python3 - "$prof/prefs.js" "$bak/settings-before.json" <<'PY'
import json, re, sys
keys = ["toolkit.legacyUserProfileCustomizations.stylesheets", "zen.widget.linux.transparency", "browser.tabs.allow_transparent_browser", "zen.theme.accent-color"]
found = {}
try:
    for line in open(sys.argv[1], encoding="utf-8"):
        m = re.match(r'user_pref\("([^"]+)",\s*(.*)\);\s*$', line)
        if m and m.group(1) in keys: found[m.group(1)] = m.group(2)
except FileNotFoundError: pass
json.dump({k: found.get(k) for k in keys}, open(sys.argv[2], "w"), indent=1)
PY
  echo "What was there before is kept in: $bak"
fi

# 2. The old loader script goes (its copy is in the backup); style files load the normal way from now on.
[ -d "$chrome/utils" ] && command rm -r "$chrome/utils"

# 3. The Transparent Zen add-on inside Zen (the "mod") is switched off; its style file is emptied.
if [ -f "$prof/zen-themes.json" ]; then
  python3 - "$prof/zen-themes.json" <<'PY'
import json, os, sys
p = sys.argv[1]; d = json.load(open(p))
for v in d.values():
    if isinstance(v, dict) and v.get("name") == "Transparent Zen": v["enabled"] = False
json.dump(d, open(p + ".tmp", "w")); os.replace(p + ".tmp", p)
PY
fi
[ -f "$chrome/zen-themes.css" ] && printf '/* emptied by Moonlit: the Transparent Zen mod is switched off (copy in .moonlit-backup) */\n' > "$chrome/zen-themes.css"

# 4. The skin: a link to this folder's theme/, and two small files that load it.
ln -sfn "$here/theme" "$chrome/moonlit"
if [ "$follow" = yes ]; then
  pal="${XDG_CONFIG_HOME:-$HOME/.config}/selene/palette.css"
  [ -f "$pal" ] || { echo "Selene's colour file was not found ($pal)."; exit 1; }
  ln -sfn "$pal" "$chrome/moonlit-selene-palette.css"
else
  command rm -f "$chrome/moonlit-selene-palette.css"
  : > "$chrome/moonlit-selene-palette.css"
fi
# Selene's own painted night in the palette in use, if it has made one: the same pictures, recoloured.
night="${XDG_CONFIG_HOME:-$HOME/.config}/selene/night/night.css"
nightline=""
command rm -f "$chrome/moonlit-selene-night.css"
if [ "$follow" = yes ] && [ -f "$night" ]; then
  ln -s "$night" "$chrome/moonlit-selene-night.css"
  nightline='@import url("moonlit-selene-night.css");\n'
fi
printf '/* Moonlit for Zen. Written by install.sh; the skin itself is in moonlit/ (a link). */\n@import url("moonlit-selene-palette.css");\n%b@import url("moonlit/chrome.css");\n' "$nightline" > "$chrome/userChrome.css"
printf '/* Moonlit for Zen. Written by install.sh. */\n%b@import url("moonlit/content.css");\n' "$nightline" > "$chrome/userContent.css"

# 5. Four settings, set at every start from user.js (lines from an earlier skin for the same settings are dropped).
tmp="$prof/user.js.moonlit-tmp"
{ [ -f "$prof/user.js" ] && grep -v -E 'toolkit\.legacyUserProfileCustomizations\.stylesheets|zen\.widget\.linux\.transparency|browser\.tabs\.allow_transparent_browser|zen\.theme\.accent-color|mod\.sameerasw\.|^// (Transparent Zen|Suppress compact|Keep web pages|The mod sets|\(dark text over|Enable userChrome|Selene accent)|moonlit' "$prof/user.js" || true
  echo '// --- Moonlit skin (zen-moonlit/install.sh) ---'
  echo 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);   // moonlit: load chrome/userChrome.css the normal way'
  echo 'user_pref("zen.widget.linux.transparency", false);   // moonlit: the window itself is solid, it can never turn see-through'
  echo 'user_pref("zen.theme.accent-color", "#E3B866");   // moonlit: Lunaris gold'
  if [ "$solid" = yes ]; then echo 'user_pref("browser.tabs.allow_transparent_browser", false);   // moonlit: pages always solid'
  else echo 'user_pref("browser.tabs.allow_transparent_browser", true);   // moonlit: pages the Transparent Zen extension restyles show the sky through'; fi
} > "$tmp"
mv -f "$tmp" "$prof/user.js"
echo "Moonlit is installed. Start Zen Browser."
