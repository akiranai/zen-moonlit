#!/usr/bin/env python3
"""Draws the northern light and packs it into theme/light: two films of 36 seconds that repeat without a seam, and a still
picture of each. Only needed when the light itself is to look different.
Needs electron, ffmpeg (with libsvtav1 and libaom) and cwebp.
  tools/light/bake.py [strip] [window]          both when nothing is named; OUT=folder writes somewhere else"""
import json, os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("OUT") or os.path.join(HERE, "../../theme/light")
SECONDS, FPS, STILL_AT = 36, 24, 11
ELECTRON = next((c for c in ["electron"] + [f"electron{n}" for n in range(60, 30, -1)] if shutil.which(c)), "electron")   # some systems put the version into the name
COLOURS = dict(Foot="#6ff2dc", Low="#2fb4c8", High="#5a4bd8", Top="#9a3fc4", Star="#e6ecff")
# drawn at, packed at, quality of the colours and of the see-through part, then for aurora.glsl: pitch of the eye, zoom, height
# of the light, gain, how fast it fades upward, how much is always lit, turn, folds; and where in the noise it stands
PIECES = {
    "strip": ((288, 1152), (144, 576), (28, 22), [.50, 1.02, 3.4, 7.5, 1.4, .60, 0, 1.35], 3),
    "window": ((1280, 720), (1280, 720), (34, 26), [.50, 1.02, 2.9, 7.5, 1.5, .25, 0, 1.35], 0),
}
PLAIN = "colorspace=bt709:range=pc"

def film(name):
    (w, h), (pw, ph), (colour, clear), shape, seed = PIECES[name]
    target = os.path.join(OUT, name + ".avif")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-filter_complex",
           f"[0:v]scale={pw}:{ph}:flags=area,format=rgba,split[a][b];[a]scale=out_color_matrix=bt709:out_range=pc,format=yuv420p10le,setparams={PLAIN}[c];[b]alphaextract,format=gray10le,setparams={PLAIN}[d]",
           "-map", "[c]", "-map", "[d]", "-c:v:0", "libsvtav1", "-preset:v:0", "4", "-crf:v:0", str(colour), "-svtav1-params:v:0", "tune=0:keyint=-1",
           "-c:v:1", "libaom-av1", "-cpu-used:v:1", "5", "-row-mt:v:1", "1", "-crf:v:1", str(clear), "-b:v:1", "0", "-g:v:1", "9999", "-loop", "0", "-f", "avif", target]
    job = dict(w=w, h=h, frames=SECONDS * FPS, shape=shape, seed=seed, colours=COLOURS, cmd=cmd)
    subprocess.run([ELECTRON, HERE], check=True, env=dict(os.environ, LIGHT_JOB=json.dumps(job), SVT_LOG="1"))
    # An animated AVIF holds four streams: a cover (colour, see-through part), then the film (the same two).
    png = os.path.join(OUT, name + ".png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(STILL_AT), "-i", target, "-filter_complex",
                    "[0:2]format=yuv444p10le[c];[0:3]format=gray10le[a];[c][a]alphamerge,format=yuva444p10le,format=rgba", "-frames:v", "1", png], check=True)
    subprocess.run(["cwebp", "-quiet", "-q", "90", "-alpha_q", "95", png, "-o", os.path.join(OUT, name + ".webp")], check=True)
    os.remove(png)
    print(f"{name}: {os.path.getsize(target) // 1024} KB")

os.makedirs(OUT, exist_ok=True)
for piece in sys.argv[1:] or PIECES:
    film(piece)
