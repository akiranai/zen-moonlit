#!/usr/bin/env python3
"""Looks inside a running Zen started for inspection (local port 2828):
    MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 zen-browser --marionette
  tools/zendev.py eval '<js value>'   run a small check in the browser's own frame
  tools/zendev.py shot out.png        picture of the frame only: web pages are not drawn, and tab
                                      titles, the address and site icons are hidden
Nothing here reads pages, history or passwords. Start Zen normally again afterwards."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import zendev_lib
if len(sys.argv) < 3: raise SystemExit(__doc__)
if sys.argv[1] == "eval": print(json.dumps(zendev_lib.js(sys.argv[2]), indent=1))
elif sys.argv[1] == "shot": open(sys.argv[2], "wb").write(zendev_lib.shot())
else: raise SystemExit(__doc__)
