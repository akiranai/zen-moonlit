#!/usr/bin/env python3
"""Looks inside a running Zen started with `zen-browser --marionette` (local port 2828), for skin work.
  tools/zendev.py eval '<js returning a value>'   run a small check in the browser's own frame
  tools/zendev.py shot out.png                    picture of the frame only: web pages are not drawn,
                                                  tab titles and the address are hidden, icons blurred
Nothing here reads pages, history or passwords."""
import base64, json, socket, sys

class M:
    def __init__(self, port=2828):
        self.s = socket.create_connection(("127.0.0.1", port), timeout=30); self.n = 0; self.buf = b""
        self._read()
        self.cmd("WebDriver:NewSession", {"capabilities": {"alwaysMatch": {}}})
        self.cmd("Marionette:SetContext", {"value": "chrome"})
    def _read(self):
        while b":" not in self.buf: self.buf += self.s.recv(65536)
        n, rest = self.buf.split(b":", 1); n = int(n)
        while len(rest) < n: rest += self.s.recv(1 << 20)
        self.buf = rest[n:]; return json.loads(rest[:n])
    def cmd(self, name, params=None):
        self.n += 1; msg = json.dumps([0, self.n, name, params or {}]).encode()
        self.s.sendall(str(len(msg)).encode() + b":" + msg)
        r = self._read()
        if r[2]: raise SystemExit(f"{name}: {r[2].get('message')}")
        return r[3]
    def js(self, script): return self.cmd("WebDriver:ExecuteScript", {"script": script, "args": []}).get("value")
    def close(self):
        try: self.cmd("WebDriver:DeleteSession")
        except SystemExit: pass

HIDE = """.tab-label, .tab-label-container, .tab-group-label, .tab-group-label-container, #urlbar-input, .urlbar-input, .urlbarView, #identity-box, .zen-current-workspace-indicator-name, .zen-workspace-name, .bookmark-item .toolbarbutton-text, .tab-icon-image, .tab-icon-stack, .bookmark-item image, .toolbarbutton-badge, #urlbar .urlbar-input-container > *, label, description { opacity: 0 !important; }"""

def shot():
    m = M()
    try:
        m.js("const s=document.createElement('style');s.id='moonlit-hide';s.textContent=%s;document.documentElement.append(s);" % json.dumps(HIDE))
        try: return base64.b64decode(m.cmd("WebDriver:TakeScreenshot", {"full": True, "hash": False})["value"])
        finally: m.js("document.getElementById('moonlit-hide')?.remove()")
    finally: m.close()

def js(script):
    m = M()
    try: return m.js("return " + script)
    finally: m.close()
