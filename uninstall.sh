#!/usr/bin/env bash
# Takes the Moonlit skin out of Zen Browser and puts back what was there before. Close Zen first.
set -euo pipefail
zen="${XDG_CONFIG_HOME:-$HOME/.config}/zen"
if [ -z "${MOONLIT_TEST:-}" ] && { pgrep -x zen-bin >/dev/null || pgrep -f "/zen-bin( |\$)" >/dev/null; }; then echo "Close Zen Browser first, then run this again."; exit 1; fi
found=no
for chrome in "$zen"/*/chrome; do
  bak="$chrome/.moonlit-backup"; prof="$(dirname "$chrome")"
  [ -d "$bak" ] || continue
  found=yes
  command rm -f "$chrome/moonlit" "$chrome/moonlit-selene-palette.css" "$chrome/moonlit-selene-night.css" "$chrome/userChrome.css" "$chrome/userContent.css"
  for f in userChrome.css userContent.css zen-themes.css utils; do [ -e "$bak/$f" ] && command cp -a "$bak/$f" "$chrome/"; done
  [ -f "$bak/zen-themes.json" ] && command cp -a "$bak/zen-themes.json" "$prof/zen-themes.json"
  if [ -f "$bak/user.js" ]; then command cp -a "$bak/user.js" "$prof/user.js"; else command rm -f "$prof/user.js"; fi
  # Settings that the old user.js did not name go back to the values they had.
  python3 - "$bak/settings-before.json" "$prof/user.js" <<'PY'
import json, sys
before = json.load(open(sys.argv[1]))
try: have = open(sys.argv[2], encoding="utf-8").read()
except FileNotFoundError: have = ""
lines = []
for k, v in before.items():
    if f'"{k}"' in have: continue
    if v is None: lines.append(f'// moonlit-restore: "{k}" had no value of its own before; reset it in about:config if needed')
    else: lines.append(f'user_pref("{k}", {v});   // moonlit-restore: back to the value from before the skin (this line can be deleted after one start)')
if lines: open(sys.argv[2], "a", encoding="utf-8").write("\n" + "\n".join(lines) + "\n")
PY
  mv "$bak" "$chrome/.moonlit-backup-restored-$(date +%Y%m%d-%H%M%S)"
  echo "Restored: $prof"
done
[ "$found" = yes ] && echo "Moonlit removed. Start Zen Browser." || echo "No Moonlit backup was found; nothing was changed."
