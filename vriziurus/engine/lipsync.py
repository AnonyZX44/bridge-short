#!/usr/bin/env python3
"""Panduan waktu mulut dari voice over. Hanya pustaka bawaan Python (ffmpeg dipakai bila bukan WAV 16-bit).

  python3 lipsync.py AUDIO.wav "Teks dialog persis seperti yang diucapkan."

Rentang bicara diukur dari kenyaringan audio. Viseme dibagi menurut ejaan, jadi berupa perkiraan.
Pakai audio suara saja, tanpa musik."""
import array, math, re, shutil, subprocess, sys, tempfile, wave
from pathlib import Path

FPS = 30
BENTUK = {"A": "A oval tinggi", "I": "I garis lebar", "E": "E oval lebar", "U": "U bulat kecil",
          "O": "O bulat sedang", "MBP": "TUTUP (M/B/P)", "FV": "F/V bibir ke gigi", "x": "transisi", "-": "diam"}


def baca(path):
    def buka(p):
        with wave.open(str(p)) as w:
            if w.getsampwidth() != 2: raise wave.Error("bukan 16-bit")
            a = array.array("h", w.readframes(w.getnframes()))
            if sys.byteorder == "big": a.byteswap()
            c = w.getnchannels()
            return a[::c], w.getframerate()
    try:
        return buka(path)
    except (wave.Error, EOFError):
        if not shutil.which("ffmpeg"):
            sys.exit("Berkas ini perlu diubah ke WAV 16-bit dulu (ffmpeg tidak tersedia).")
        with tempfile.TemporaryDirectory() as d:
            t = Path(d) / "a.wav"
            r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", str(t)])
            if r.returncode: sys.exit("Audio tidak terbaca.")
            return buka(t)


def rentang(x, sr):
    n = max(1, sr // 100)
    e = [math.sqrt(sum(v * v for v in x[i:i + n]) / n) for i in range(0, len(x) - n, n)]
    if not e or max(e) < 50: return []
    s = sorted(e)
    puncak, dasar = s[int(len(s) * .95)], s[int(len(s) * .05)]
    b = max(puncak * .10, min(dasar * 2.5, puncak * .3))
    seg = []
    for i, v in enumerate(e):
        if v >= b:
            if seg and i - seg[-1][1] <= 18: seg[-1][1] = i + 1   # jeda < 0,18 detik disambung
            else: seg.append([i, i + 1])
    return [(a / 100, z / 100) for a, z in seg if z - a >= 6]


def viseme(teks):
    t = re.sub(r"\([^)]*\)|<[^>]*>|\[[^\]]*\]", " ", teks).lower()
    o = []
    for h in re.sub(r"[^a-z]", "", t.replace("ng", "x").replace("ny", "x")):
        v, w = ({"a": "A", "i": "I", "y": "I", "e": "E", "u": "U", "w": "U", "o": "O"}.get(h), 1.0)
        if v is None: v, w = ("MBP", .6) if h in "mbp" else ("FV", .5) if h in "fv" else ("x", .35)
        if o and o[-1][0] == v == "x": continue
        o.append((v, w))
    return o


def frame(seg, vis, total):
    f = ["-"] * max(1, round(total * FPS))
    idx = [i for i in range(len(f)) if any(a - .034 <= i / FPS < z for a, z in seg)]
    if not vis or not idx: return f
    jml, k = sum(w for _, w in vis), 0.0
    batas = []
    for v, w in vis:
        k += w; batas.append((k / jml * len(idx), v))
    j = 0
    for n, i in enumerate(idx):
        while j < len(batas) - 1 and n + .5 > batas[j][0]: j += 1
        f[i] = batas[j][1]
    # M/B/P minimal 2 frame; bentuk lain yang hanya 1 frame dilebur supaya tidak gemetar
    for n in range(len(idx) - 1):
        i, q = idx[n], idx[n + 1]
        if f[i] == "MBP" and f[q] != "MBP" and (n == 0 or f[idx[n - 1]] != "MBP"): f[q] = "MBP"
    for n in range(1, len(idx) - 1):
        a, i, q = idx[n - 1], idx[n], idx[n + 1]
        if f[i] != "MBP" and f[i] != f[a] and f[i] != f[q] and f[a] != "-": f[i] = f[a] if f[a] != "MBP" else f[q]
    return f


def main(path, teks):
    x, sr = baca(path); total = len(x) / sr; seg = rentang(x, sr)
    print(f"DURASI {total:.2f} detik, {round(total * FPS)} frame pada {FPS} fps")
    if not seg:
        print("Tidak ada suara terdeteksi. Mulut tertutup sepanjang klip."); return 1
    print("MULUT AKTIF:", ", ".join(f"{a:.2f}-{z:.2f}" for a, z in seg))
    p, diam = 0.0, []
    for a, z in seg + [(total, total)]:
        if a - p >= .18: diam.append(f"{p:.2f}-{a:.2f}")
        p = z
    print("MULUT TERTUTUP:", ", ".join(diam) or "tidak ada jeda panjang")
    kata = len(re.findall(r"\w+", re.sub(r"<[^>]*>|\[[^\]]*\]|\([^)]*\)", " ", teks))); laju = kata / sum(z - a for a, z in seg)
    if kata and not 1.2 <= laju <= 6.5: print(f"PERIKSA: laju {laju:.1f} kata per detik tidak wajar, teks dan audio mungkin tidak cocok")
    f = frame(seg, viseme(teks), total)
    print("\nframe | detik | mulut"); i = 0
    while i < len(f):
        j = i
        while j < len(f) and f[j] == f[i]: j += 1
        print(f"{i}-{j - 1} | {i / FPS:.2f} | {BENTUK[f[i]]}"); i = j
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 3: print(__doc__); sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
