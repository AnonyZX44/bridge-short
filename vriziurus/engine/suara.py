"""Voice over, musik latar, efek suara. Semua musik dan efek dibuat dari sintesis sendiri, jadi bebas lisensi."""
import subprocess, sys, shutil
from pathlib import Path
import numpy as np
SR = 48000
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))


def baca(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    if r.returncode or not r.stdout: raise RuntimeError(f"audio tidak terbaca: {p}")
    return np.frombuffer(r.stdout, np.float32).copy()


def potong(x):
    """Buang hening di ujung (sisakan 60 ms) dan ratakan kenyaringan."""
    n = SR // 100; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); 
    if not len(e) or e.max() < 1e-4: return x, False
    m = np.where(e > e.max() * .04)[0]; a, b = max(0, m[0] - 6) * n, min(len(e), m[-1] + 9) * n; x = x[a:b]; ak = e[e > e.max() * .15]; return x * (.105 / np.sqrt((ak ** 2).mean())), True


def _lp(x, f):  # tapis rendah lewat FFT
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (q / f) ** 4), len(x))


def langkah(k, r):
    n = int(.13 * SR); t = np.arange(n) / SR; return k * (.5 * np.sin(2 * np.pi * (82 - 200 * t) * t) * np.exp(-t * 48) + .22 * _lp(r.normal(size=n), 1500) * np.exp(-t * 70) * 3)
def ketuk(r): n = int(.16 * SR); t = np.arange(n) / SR; return .35 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 45) + .2 * _lp(r.normal(size=n), 2600) * np.exp(-t * 90) * 2
def pop(f=520): n = int(.12 * SR); t = np.arange(n) / SR; return .28 * np.sin(2 * np.pi * (f + 2600 * t) * t) * np.exp(-t * 30)
def desir(r, d=.28): n = int(d * SR); t = np.linspace(0, 1, n); return .10 * _lp(r.normal(size=n), 2400) * np.sin(np.pi * t) ** 2 * 3
def petik(f, d=.7, k=.12): n = int(d * SR); t = np.arange(n) / SR; return k * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .12 * np.sin(8 * np.pi * f * t) * np.exp(-t * 25)) * np.exp(-t * 5.5) * np.minimum(1, t * 400)


SUASANA = {"RM": (500, .006, None), "SK": (900, .010, "gumam"), "GG": (1500, .009, "burung"), "NT": (700, .010, "jangkrik"), "WR": (1100, .010, "burung"), "XX": (400, .004, None)}


def suasana(kode, n, r, malam=False):
    f, k, j = SUASANA[kode[:2]]; w = _lp(r.normal(size=n), f); w *= k / (w.std() + 1e-9); t = np.arange(n) / SR
    if kode in ("RM4",): j = "burung"
    if malam and j == "burung": j = "jangkrik"
    if j == "burung":
        a = r.uniform(.3, 2)
        while a < n / SR - .4:
            for q in range(r.integers(2, 5)):
                i = int((a + q * .13) * SR); m = int(.09 * SR)
                if i + m < n: u = np.arange(m) / SR; w[i:i + m] += .018 * np.sin(2 * np.pi * (3100 + 900 * np.sin(u * 60)) * u) * np.sin(np.pi * u / .09)
            a += r.uniform(1.6, 4.5)
    if j == "jangkrik": w += .006 * np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 14 * t) > .2) * (np.sin(2 * np.pi * .9 * t) > -.2)
    if j == "gumam": g = _lp(r.normal(size=n), 420); w += .010 * g / (g.std() + 1e-9) * (.6 + .4 * np.sin(2 * np.pi * .4 * t))
    return w


def musik(n, gaya, r):
    out = np.zeros(n + SR * 2)
    if gaya in ("tidak", None, ""): return out[:n]
    bpm, akor, sk = {"ceria": (112, ((0, 4, 7), (5, 9, 12), (7, 11, 14), (0, 4, 7)), .055), "hangat": (76, ((0, 4, 7), (9, 12, 16), (5, 9, 12), (7, 11, 14)), .060), "tegang": (92, ((0, 3, 7), (0, 3, 8), (0, 5, 8), (0, 3, 7)), .055), "misteri": (84, ((0, 3, 7), (8, 12, 15), (5, 8, 12), (7, 10, 14)), .055)}.get(gaya, (100, ((0, 4, 7), (5, 9, 12), (7, 11, 14), (0, 4, 7)), .05))
    b = 60 / bpm / 2; i = 0; po = {"ceria": (0, 2, 1, 2, 0, 2, 1, 3), "hangat": (0, 1, 2, 3, 2, 1, 2, 1)}.get(gaya, (0, None, 1, None, 2, None, 1, None))
    while i * b < n / SR:
        a = akor[(i // 8) % 4]; q = po[i % 8]; p = int(i * b * SR)
        if q is not None: f = 261.6 * 2 ** ((a[q % 3] + (12 if q == 3 else 0)) / 12); s = petik(f, .8, sk * (1.1 if i % 4 == 0 else .8)); out[p:p + len(s)] += s[:len(out) - p]
        if i % 8 in (0, 4): s = petik(130.8 * 2 ** (a[0] / 12), 1.1, sk * 1.2); out[p:p + len(s)] += s[:len(out) - p]
        i += 1
    return out[:n]
