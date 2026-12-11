#!/usr/bin/env python3
"""Checks that the Zen window is really solid on screen (Hyprland, needs grim and Pillow, and Zen
started for inspection as tools/zendev.py describes). It compares a corner of the tab strip as Zen
draws it with the same corner as it shows on screen: if the window were see-through, the desktop
would show and the two would differ. Prints the difference (0 = identical, 255 = opposite)."""
import io, json, subprocess, sys, base64
from PIL import Image, ImageChops, ImageStat
sys.path.insert(0, __import__("os").path.dirname(__file__))

def main():
    clients = json.loads(subprocess.check_output(["hyprctl", "clients", "-j"]))
    zen = max((c for c in clients if c["class"] == "zen"), key=lambda c: c["size"][0] * c["size"][1], default=None)
    if not zen: raise SystemExit("No Zen window found.")
    active = json.loads(subprocess.check_output(["hyprctl", "monitors", "-j"]))
    if zen["workspace"]["name"] not in [m["activeWorkspace"]["name"] for m in active]:
        raise SystemExit("The Zen window is not on a workspace that is showing; nothing to compare.")
    x, y = zen["at"]; w, h = zen["size"]
    box = (20, h - 230, 240, h - 40)          # tab strip, lower part: moon and stars, no tab titles
    grab = subprocess.check_output(["grim", "-g", f"{x + box[0]},{y + box[1]} {box[2] - box[0]}x{box[3] - box[1]}", "-"])
    screen = Image.open(io.BytesIO(grab)).convert("RGB")
    import zendev_lib
    inner = Image.open(io.BytesIO(zendev_lib.shot())).convert("RGB").crop(box)
    if inner.size != screen.size: inner = inner.resize(screen.size)
    diff = ImageStat.Stat(ImageChops.difference(screen, inner)).mean
    mean = sum(diff) / 3
    print(f"difference {mean:.1f}  (screen mean colour {tuple(round(v) for v in ImageStat.Stat(screen).mean)})")
    if len(sys.argv) > 1: screen.save(sys.argv[1])
    sys.exit(0 if mean < 12 else 2)
main()
