"""Dasar mesin: bentuk 3D, matriks, tekstur teks, dan jembatan ke raster.c."""
import ctypes, hashlib, os, shutil, subprocess, sys, tempfile
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

DI = Path(__file__).resolve().parent
FONT = str(DI / "font" / "Anton-Regular.ttf")
TANPA_BAYANG, POLOS, TANPA_GARIS, SATU_SISI, TEPI, DEPAN, PUTAR = 1, 2, 4, 8, 16, 32, 64


def pustaka():
    src = DI / "raster.c"
    so = Path(tempfile.gettempdir()) / f"vrz_{hashlib.md5(src.read_bytes()).hexdigest()[:10]}.so"
    if not so.exists():
        tmp = so.with_suffix(f".{os.getpid()}")
        for cc in (["gcc"], ["cc"], ["clang"], [sys.executable, "-m", "ziglang", "cc"]):
            if cc[0] != sys.executable and not shutil.which(cc[0]): continue
            r = subprocess.run(cc + ["-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", str(tmp), str(src), "-lm"], capture_output=True, text=True)
            if r.returncode == 0:
                os.replace(tmp, so); break
        else:
            sys.exit("TAHAP GAGAL: kompilasi perender. Tidak ada kompiler C. Coba: pip install --break-system-packages ziglang, lalu ulangi.")
    return ctypes.CDLL(str(so))


_L = None
_v, _n, _t, _tab = [], [], [], []
_nv = _nt = 0


def daftar(v, t, n=None):
    """Simpan mesh, kembalikan nomornya."""
    global _nv, _nt
    v = np.asarray(v, np.float32); t = np.asarray(t, np.int32)
    if n is None:
        f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
        for k in range(3): np.add.at(n, t[:, k], f)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    _tab.append((_nv, len(v), _nt, len(t))); _v.append(v); _n.append(np.asarray(n, np.float32)); _t.append(t)
    _nv += len(v); _nt += len(t)
    return len(_tab) - 1


@lru_cache(None)
def kotak(w, h, d, r=0.0, seg=3, kerucut=1.0, geser=0.0):
    """Balok bersudut tumpul. kerucut = perbandingan lebar bawah terhadap atas."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)
    V, N, T = [], [], []; k = max(1, seg) * 2 + 1 if r > 0 else 1
    a = np.linspace(-np.pi / 4, np.pi / 4, max(1, seg) + 1) if r > 0 else None
    for ax in range(3):
        for s in (-1, 1):
            u, vv = (ax + 1) % 3, (ax + 2) % 3; H = np.array([w, h, d]) / 2
            if r > 0:
                g = np.linspace(-1, 1, 2 * max(1, seg) + 2); q = np.tan(g[:max(1, seg) + 1] * np.pi / 4)
                e = np.concatenate([-np.tan(np.linspace(1, 0, seg + 1) * np.pi / 4), np.tan(np.linspace(0, 1, seg + 1) * np.pi / 4)])
                sd = np.concatenate([-np.ones(seg + 1), np.ones(seg + 1)])
            else: e = np.array([-0., 0.]); sd = np.array([-1., 1.])
            A, B = np.meshgrid(np.arange(len(e)), np.arange(len(e)), indexing="ij")
            dirn = np.zeros(A.shape + (3,)); dirn[..., ax] = s; dirn[..., u] = e[A]; dirn[..., vv] = e[B]
            dirn /= np.linalg.norm(dirn, axis=-1, keepdims=True); p = np.zeros_like(dirn)
            p[..., ax] = s * (H[ax] - r); p[..., u] = sd[A] * (H[u] - r); p[..., vv] = sd[B] * (H[vv] - r); p += dirn * r
            b = len(V) and sum(len(x) for x in V); m = len(e); V.append(p.reshape(-1, 3)); N.append(dirn.reshape(-1, 3))
            i = (np.arange(m - 1)[:, None] * m + np.arange(m - 1)).ravel() + b
            q1, q2 = np.stack([i, i + m, i + m + 1], 1), np.stack([i, i + m + 1, i + 1], 1)
            t = np.concatenate([q1, q2]); T.append(t if s > 0 else t[:, ::-1])
    V = np.concatenate(V); N = np.concatenate(N)
    if kerucut != 1 or geser:
        f = 1 + (kerucut - 1) * (0.5 - V[:, 1] / h); V[:, 0] *= f; V[:, 2] *= f; V[:, 2] += geser * (0.5 - V[:, 1] / h)
    return daftar(V, np.concatenate(T), N)


def _cincin(R, m, rata=None):
    """Loft: R = daftar (y, setengah lebar, setengah dalam, pangkat, geser z). Kembalikan titik."""
    a = np.linspace(0, 2 * np.pi, m, endpoint=False); out = []
    for y, w, d, e, z in R:
        c, s = np.sin(a), np.cos(a); q = (np.abs(c) ** e + np.abs(s) ** e) ** (-1 / e)
        out.append(np.stack([w * c * q, np.full(m, y), d * s * q + z], 1))
    return np.array(out)


def halus(R, n):
    """Haluskan profil dengan Catmull-Rom."""
    R = np.array(R, float); P = np.vstack([2 * R[0] - R[1], R, 2 * R[-1] - R[-2]]); o = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o.append(R[-1]); return np.array(o)


@lru_cache(None)
def loft(R, m=28, n=4, tutup=True, lipat=0.0, nl=7):
    P = _cincin(halus(R, n) if n > 1 else R, m); k = len(P)
    if lipat:
        a = np.linspace(0, 2 * np.pi, m, endpoint=False); g = np.linspace(0, 1, k)[:, None]
        f = 1 + lipat * (1 - g) * np.cos(nl * a)[None]; P[..., 0] *= f; P[..., 2] *= f
    V = P.reshape(-1, 3); i = (np.arange(k - 1)[:, None] * m + np.arange(m)).ravel(); j = (np.arange(k - 1)[:, None] * m + (np.arange(m) + 1) % m).ravel()
    T = [np.stack([i, j, j + m], 1), np.stack([i, j + m, i + m], 1)]
    if P[-1, 0, 1] < P[0, 0, 1]: T = [t[:, ::-1] for t in T]
    if tutup:
        b = len(V)
        for e, r in ((0, 1), (k - 1, 0)):
            c = P[e].mean(0); V = np.vstack([V, P[e], c]); q = np.arange(m); t = np.stack([b + q, b + (q + 1) % m, np.full(m, b + m)], 1)
            naik = P[-1, 0, 1] > P[0, 0, 1]; T.append(t[:, ::-1] if (r == 1) == naik else t); b += m + 1
    return daftar(V, np.concatenate(T))


def permukaan(R, m=28, n=4):
    """Fungsi z depan sebuah loft pada (x, y), untuk menempelkan garis lipatan."""
    H = halus(R, n)
    def z(x, y):
        w, d, e, g = [np.interp(y, H[:, 0], H[:, k]) if H[-1, 0] > H[0, 0] else np.interp(-y, -H[:, 0], H[:, k]) for k in (1, 2, 3, 4)]
        t = np.clip(np.abs(x) / w, 0, .995); return d * (1 - t ** e) ** (1 / e) + g
    return z


@lru_cache(None)
def bola(rx, ry, rz, m=20, k=12):
    a = np.linspace(0, np.pi, k + 1); R = tuple((float(-ry * np.cos(t)), max(1e-5, float(rx * np.sin(t))), max(1e-5, float(rz * np.sin(t))), 2., 0.) for t in a)
    P = _cincin(R, m); V = P.reshape(-1, 3); N = V / np.array([rx, ry, rz]) ** 2; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    i = (np.arange(k)[:, None] * m + np.arange(m)).ravel(); j = (np.arange(k)[:, None] * m + (np.arange(m) + 1) % m).ravel()
    return daftar(V, np.concatenate([np.stack([i, j, j + m], 1), np.stack([i, j + m, i + m], 1)]), N)


@lru_cache(None)
def tabung(r1, r2, h, m=16):
    """Tabung/kerucut: r1 bawah, r2 atas, pusat di alas."""
    return loft(((0., r1, r1, 2., 0.), (h, max(r2, 1e-4), max(r2, 1e-4), 2., 0.)), m, 1)


@lru_cache(None)
def bidang(w=1., h=1.):
    return daftar([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], [[0, 1, 2], [0, 2, 3]], [[0, 0, 1]] * 4)


@lru_cache(None)
def pita(titik, tebal, tutup=False, bulat=.35):
    """Garis bertebal dari titik 3D (menghadap +z)."""
    P = np.array(titik, float)
    if tutup: P = np.vstack([P, P[:1]])
    d = np.gradient(P, axis=0); d[:, 2] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    if tutup: q = d[0] + d[-1]; q /= np.linalg.norm(q) + 1e-9; d[0] = d[-1] = q
    n = np.stack([-d[:, 1], d[:, 0], 0 * d[:, 0]], 1); g = np.ones(len(P))
    if not tutup: g = np.clip(np.minimum(np.linspace(0, 1, len(P)), np.linspace(1, 0, len(P))) * 6 + bulat, 0, 1)
    A, B = P + n * (tebal / 2 * g)[:, None], P - n * (tebal / 2 * g)[:, None]; m = len(P); i = np.arange(m - 1)
    return daftar(np.vstack([A, B]), np.concatenate([np.stack([i, i + m, i + 1], 1), np.stack([i + 1, i + m, i + m + 1], 1)]), np.tile([0, 0, 1.], (2 * m, 1)))


@lru_cache(None)
def cincin(R, r, m=24, k=8):
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, m, endpoint=False), np.linspace(0, 2 * np.pi, k, endpoint=False), indexing="ij")
    V = np.stack([(R + r * np.cos(b)) * np.cos(a), (R + r * np.cos(b)) * np.sin(a), r * np.sin(b)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(m), np.arange(k), indexing="ij"); f = lambda x, y: ((x % m) * k + y % k).ravel()
    return daftar(V, np.concatenate([np.stack([f(i, j), f(i + 1, j), f(i + 1, j + 1)], 1), np.stack([f(i, j), f(i + 1, j + 1), f(i, j + 1)], 1)]))


@lru_cache(None)
def poligon(titik, tebal=.01):
    """Poligon datar (kipas dari pusat) dengan sedikit tebal."""
    P = np.array(titik, float); m = len(P); c = P.mean(0)
    V = np.vstack([np.c_[P, np.full(m, tebal)], [[*c, tebal]], np.c_[P, np.zeros(m)]]); i = np.arange(m); j = (i + 1) % m
    return daftar(V, np.concatenate([np.stack([i, j, np.full(m, m)], 1), np.stack([m + 1 + i, m + 1 + j, j], 1), np.stack([m + 1 + i, j, i], 1)]))


def bintang(r, k=5, dalam=.45):
    return tuple((float(r * (1 if i % 2 == 0 else dalam) * np.sin(i * np.pi / k)), float(r * (1 if i % 2 == 0 else dalam) * np.cos(i * np.pi / k))) for i in range(2 * k))


# ---- matriks 4x4
def I(): return np.eye(4)
def G(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = x, y, z; return m
def S(x, y=None, z=None): m = np.eye(4); m[0, 0] = x; m[1, 1] = x if y is None else y; m[2, 2] = x if z is None else z; return m
def RX(a): c, s = np.cos(a), np.sin(a); m = np.eye(4); m[1, 1] = c; m[1, 2] = -s; m[2, 1] = s; m[2, 2] = c; return m
def RY(a): c, s = np.cos(a), np.sin(a); m = np.eye(4); m[0, 0] = c; m[0, 2] = s; m[2, 0] = -s; m[2, 2] = c; return m
def RZ(a): c, s = np.cos(a), np.sin(a); m = np.eye(4); m[0, 0] = c; m[0, 1] = -s; m[1, 0] = s; m[1, 1] = c; return m


def warna(h):
    if not isinstance(h, str): return h
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---- tekstur
_tx, _tx_i, _tx_n = [], {}, 0


def tekstur(kunci, buat):
    global _tx_n
    if kunci not in _tx_i:
        a = np.asarray(buat().convert("RGB"), np.uint8); _tx_i[kunci] = len(_tx); _tx.append((_tx_n, a.shape[1], a.shape[0], a)); _tx_n += a.size
    return _tx_i[kunci]


def teks(isi, latar="#1F3A6E", tinta="#F5F0E0", w=512, h=192, bingkai=None, ukuran=None, sejajar="center", font=None):
    """Tekstur papan bertulisan. isi boleh beberapa baris."""
    def buat():
        im = Image.new("RGB", (w, h), latar); d = ImageDraw.Draw(im); b = isi.split("\n"); u = ukuran or int(h * .78 / len(b))
        while u > 8:
            f = ImageFont.truetype(font or FONT, u); x = d.multiline_textbbox((0, 0), isi, font=f, spacing=u * .18, align=sejajar)
            if x[2] - x[0] < w * .9 and x[3] - x[1] < h * .88: break
            u = int(u * .94)
        px = (w - (x[2] - x[0])) / 2 - x[0] if sejajar == "center" else w * .05
        d.multiline_text((px, (h - (x[3] - x[1])) / 2 - x[1]), isi, font=f, fill=tinta, spacing=u * .18, align=sejajar)
        if bingkai: d.rectangle([w * .02, h * .05, w * .98, h * .95], outline=bingkai, width=max(3, h // 40))
        return im
    return tekstur(("t", isi, latar, tinta, w, h, bingkai, ukuran, sejajar), buat)


class Adegan:
    """Kumpulan objek satu frame."""
    def __init__(s): s.M, s.ob, s.mt = [], [], []; s.g = 1000
    def grup(s): s.g += 1; return s.g
    def tambah(s, mesh, M, c, c2=None, pola=0, skala=1., flag=0, tx=0, grup=None, kilap=0., alfa=1., ps=(1, 1, 1)):
        s.ob.append(mesh); s.M.append(M[:3]); c = warna(c); c2 = warna(c2) if c2 else c
        s.mt.append((*c, *c2, pola, skala, flag, tx, grup if grup is not None else s.grup(), kilap, alfa, *ps))
    def gabung(s, o):
        s.ob += o.ob; s.M += o.M; s.mt += o.mt; return s


_c = {}


def _data():
    if _c.get("n") != (len(_tab), len(_tx)):
        _c.update(n=(len(_tab), len(_tx)), V=np.concatenate(_v), N=np.concatenate(_n), T=np.concatenate(_t), ms=np.array(_tab, np.int32),
                  tx=np.array([t[:3] for t in _tx] or [(0, 1, 1)], np.int32), TX=np.concatenate([t[3].ravel() for t in _tx] or [np.zeros(3, np.uint8)]))
    return _c


def render(ad, kam, cahaya, W, H, ss=2):
    """kam: dict pos, lihat, fov(derajat tegak), fokus, bukaan. cahaya: dict."""
    global _L
    if _L is None: _L = pustaka()
    d = _data(); p = np.array(kam["pos"], float); b = p - np.array(kam["lihat"], float); b /= np.linalg.norm(b)
    r = np.cross([0, 1, 0], b); r /= np.linalg.norm(r); u = np.cross(b, r)
    if kam.get("miring"): c, s = np.cos(kam["miring"]), np.sin(kam["miring"]); r, u = r * c + u * s, u * c - r * s
    cam = np.array([*p, *r, *u, *b, 1 / np.tan(np.radians(kam["fov"]) / 2)], np.float32)
    L = np.array(cahaya["arah"], float); L /= np.linalg.norm(L); lp = cahaya.get("lampu", [])[:6]
    par = np.array([*L, *cahaya["terang"], *cahaya["bayang"], *cahaya["kabut"], cahaya.get("jarak", 40), cahaya.get("langit", 4), 1.15, kam.get("fokus", 3), kam.get("bukaan", 0),
                    kam.get("benih", 0), *cahaya.get("pusat", (0, .8, 0)), cahaya.get("jari", 5.), len(lp), *[x for l in lp for x in l]], np.float32)
    out = np.empty((H, W, 3), np.uint8); f = lambda a: np.ascontiguousarray(a).ctypes.data_as(ctypes.c_void_p)
    M = np.array(ad.M, np.float32); ob = np.array(ad.ob, np.int32); mt = np.array(ad.mt, np.float32)
    _L.render(W, H, ss, len(ob), f(M), f(ob), f(d["ms"]), f(d["V"]), f(d["N"]), f(d["T"]), f(mt), f(cam), f(par), f(d["tx"]), f(d["TX"]), f(out))
    return out
