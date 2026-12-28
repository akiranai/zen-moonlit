#!/usr/bin/env bash
# Takes the Moonlit skin out of Zen Browser and puts back what was there before. Close Zen first.
# What was added since the skin was installed (own lines in user.js, other Zen mods) stays.
set -euo pipefail
zen="${XDG_CONFIG_HOME:-$HOME/.config}/zen"
if [ -z "${MOONLIT_TEST:-}" ] && { pgrep -x zen-bin >/dev/null || pgrep -f "/zen-bin( |\$)" >/dev/null; }; then echo "Close Zen Browser first, then run this again."; exit 1; fi
found=no
for chrome in "$zen"/*/chrome; do
  bak="$chrome/.moonlit-backup"; prof="$(dirname "$chrome")"
  [ -d "$bak" ] || continue
  found=yes
  command rm -f "$chrome/moonlit" "$chrome/moonlit-selene-palette.css" "$chrome/moonlit-selene-night.css" "$chrome/userChrome.css" "$chrome/userContent.css"
  for f in userChrome.css userContent.css utils; do if [ -e "$bak/$f" ] && [ ! -e "$chrome/$f" ]; then command cp -a "$bak/$f" "$chrome/"; fi; done
  # The mods' style file comes back only if it is still the emptied one; otherwise Zen has written a newer one.
  if [ -f "$bak/zen-themes.css" ] && grep -qs '^/\* emptied by Moonlit' "$chrome/zen-themes.css"; then command cp -a "$bak/zen-themes.css" "$chrome/"; fi
  python3 - "$prof" "$bak" <<'PY'
import json, os, re, sys
prof, bak = sys.argv[1:3]

def read(path):
    try: return open(path, encoding="utf-8").read()
    except FileNotFoundError: return ""

def write(path, text):
    with open(path + ".tmp", "w", encoding="utf-8") as f: f.write(text)
    os.replace(path + ".tmp", path)

# The Transparent Zen mod is switched on again if it was on.
now, old = read(prof + "/zen-themes.json"), read(bak + "/zen-themes.json")
if now and old:
    now, old = json.loads(now), json.loads(old)
    for key, mod in now.items():
        if isinstance(mod, dict) and mod.get("name") == "Transparent Zen" and isinstance(old.get(key), dict):
            if "enabled" in old[key]: mod["enabled"] = old[key]["enabled"]
            else: mod.pop("enabled", None)
    write(prof + "/zen-themes.json", json.dumps(now))

# user.js: the skin's own lines go, and the lines that install.sh took out come back.
OURS = re.compile(r"// (moonlit|--- Moonlit skin)")
TAKEN = re.compile(r"toolkit\.legacyUserProfileCustomizations\.stylesheets|zen\.widget\.linux\.transparency|browser\.tabs\.allow_transparent_browser|zen\.theme\.accent-color|mod\.sameerasw\."
                   r"|^// (Transparent Zen|Suppress compact|Keep web pages|The mod sets|\(dark text over|Enable userChrome|Selene accent)")
lines = [l for l in read(prof + "/user.js").splitlines() if not OURS.search(l)]
lines += [l for l in read(bak + "/user.js").splitlines() if TAKEN.search(l) and not OURS.search(l) and l not in lines]
# Settings that no line names go back to the values they had.
have = "\n".join(lines); before = json.loads(read(bak + "/settings-before.json") or "{}")
for key, value in before.items():
    if f'"{key}"' in have: continue
    if value is None: lines.append(f'// moonlit-restore: "{key}" had no value of its own before; reset it in about:config if needed')
    else: lines.append(f'user_pref("{key}", {value});   // moonlit-restore: back to the value from before the skin (this line can be deleted after one start)')
if lines: write(prof + "/user.js", "\n".join(lines) + "\n")
elif os.path.exists(prof + "/user.js"): os.remove(prof + "/user.js")
PY
  mv "$bak" "$chrome/.moonlit-backup-restored-$(date +%Y%m%d-%H%M%S)"
  echo "Restored: $prof"
done
if [ "$found" = yes ]; then echo "Moonlit removed. Start Zen Browser."; else echo "No Moonlit backup was found; nothing was changed."; fi
