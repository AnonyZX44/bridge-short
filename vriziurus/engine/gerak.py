"""Gerak tokoh: rencana pijakan kaki, akting, ekspresi, arah mata, mulut dari audio, dan pegas supaya gerak punya bobot."""
import re
import numpy as np
from tokoh import *

FPS = 30
SAL = ["x", "z", "yaw", "y", "b_pitch", "b_roll", "b_yaw", "pipih", "bahu", "k_yaw", "k_pitch", "k_roll", "rx", "ry", "rz", "lx", "ly", "lz", "rp", "lp",
       "alis_n", "alis_m", "lid", "putih", "senyum", "gelombang", "keringat", "mx", "my", "turun"]
IX = {k: i for i, k in enumerate(SAL)}
ISTIRAHAT = dict(rx=-.325, ry=.13, rz=.09, lx=.325, ly=.13, lz=.09, pipih=1.)
# emosi -> pose dasar (selisih dari istirahat)
EMOSI = {
 "datar": {}, "biasa": {}, "santai": dict(b_roll=.03, k_roll=.05, lid=.12, senyum=.2),
 "senang": dict(alis_m=.28, alis_n=.5, senyum=.8, bahu=.012, k_pitch=-.06), "bangga": dict(alis_m=.25, b_pitch=-.09, k_pitch=-.10, senyum=.55, alis_n=.3, bahu=.012),
 "sedih": dict(b_pitch=.10, k_pitch=.24, bahu=-.025, alis_m=.75, lid=.30, senyum=-.7, my=-.5), "haru": dict(k_pitch=.05, alis_m=.7, alis_n=.3, senyum=.3, bahu=-.01),
 "marah": dict(b_pitch=.12, k_pitch=.05, alis_m=-.85, alis_n=-.2, senyum=-.6, bahu=.02), "kesal": dict(b_pitch=.05, alis_m=-.5, lid=.25, senyum=-.45),
 "kaget": dict(b_pitch=-.14, k_pitch=-.10, alis_n=1.1, bahu=.03, putih=.8), "gugup": dict(alis_m=.6, alis_n=.2, gelombang=1, keringat=.6, bahu=.02, b_pitch=.04),
 "takut": dict(b_pitch=-.08, alis_m=.8, alis_n=.5, gelombang=1, keringat=.7, bahu=.035), "curiga": dict(b_pitch=.10, k_roll=.12, alis_m=-.35, lid=.38, senyum=-.2),
 "malas": dict(b_pitch=.09, b_roll=.05, k_roll=.12, k_pitch=.08, lid=.48, bahu=-.025), "pasrah": dict(b_pitch=.06, k_pitch=.08, lid=.42, bahu=-.03, senyum=-.3),
 "bingung": dict(k_roll=.17, alis_n=.35, alis_m=.35, senyum=-.2), "licik": dict(k_pitch=.06, lid=.42, senyum=.5, k_roll=-.06), "malu": dict(b_pitch=.06, k_pitch=.17, k_roll=.10, alis_m=.5, senyum=.35, my=-.4),
 "tegas": dict(b_pitch=.03, alis_m=-.4, k_pitch=-.02), "semangat": dict(alis_m=.25, alis_n=.6, senyum=.7, b_pitch=-.03, bahu=.015), "lembut": dict(alis_m=.28, senyum=.4, k_roll=.06, alis_n=.15), "yakin": dict(alis_n=.2, senyum=.4, k_pitch=-.05),
 "tidur": dict(lid=1., b_pitch=.10, k_pitch=.22, k_roll=.15, bahu=-.02),
}
SAMA = {"lucu": "senang", "ceria": "senang", "gembira": "senang", "heboh": "semangat", "panik": "takut", "cemas": "gugup", "khawatir": "gugup", "lesu": "sedih", "kecewa": "sedih", "tersentuh": "haru", "hangat": "lembut", "ramah": "lembut",
        "heran": "bingung", "penasaran": "bingung", "menyelidik": "curiga", "sinis": "licik", "usil": "licik", "galak": "marah", "tegang": "gugup", "polos": "biasa", "serius": "tegas", "tenang": "santai", "lelah": "malas", "mengantuk": "malas", "terkejut": "kaget", "kikuk": "malu", "ragu": "gugup"}


def emosi_baku(e):
    for w in re.findall(r"[a-z]+", (e or "datar").lower()):
        if w in EMOSI: return w
        if w in SAMA: return SAMA[w]
    return "datar"


# gestur: daftar (detik, {saluran: nilai}). Tangan: r=kanan tokoh. Nilai None = kembali ke dasar.
_kiri = lambda g: [(t, {({"rx": "lx", "ry": "ly", "rz": "lz", "rp": "lp"}.get(k, k)): (-v if k in ("rx", "b_yaw", "k_yaw", "k_roll", "b_roll") else v) for k, v in d.items()}) for t, d in g]
GESTUR = {
 "tunjuk": [(0, dict(rx=-.28, ry=.24, rz=.16, b_yaw=-.10)), (.22, dict(rx=-.20, ry=.40, rz=.42, b_yaw=.20, b_pitch=.07)), (.95, dict(rx=-.20, ry=.37, rz=.40, b_yaw=.16, b_pitch=.05)), (1.35, {})],
 "buka_tangan": [(0, dict(rx=-.22, ry=.20, rz=.26, lx=.22, ly=.20, lz=.26)), (.25, dict(rx=-.40, ry=.31, rz=.27, lx=.40, ly=.31, lz=.27, bahu=.022, k_roll=.08)), (1.0, dict(rx=-.38, ry=.28, rz=.26, lx=.38, ly=.28, lz=.26)), (1.4, {})],
 "tekan": [(0, dict(rx=-.20, ry=.36, rz=.28)), (.20, dict(rx=-.19, ry=.20, rz=.33, k_pitch=.09, b_pitch=.05)), (.46, dict(rx=-.20, ry=.33, rz=.29)), (.66, dict(rx=-.19, ry=.20, rz=.33, k_pitch=.09, b_pitch=.05)), (1.05, {})],
 "satu_tangan": [(0, dict(rx=-.24, ry=.18, rz=.22)), (.25, dict(rx=-.33, ry=.33, rz=.30, k_roll=-.07, b_yaw=.08)), (.9, dict(rx=-.31, ry=.29, rz=.30)), (1.25, {})],
 "dua_tangan": [(0, dict(rx=-.13, ry=.20, rz=.30, lx=.13, ly=.20, lz=.30)), (.28, dict(rx=-.21, ry=.29, rz=.33, lx=.21, ly=.29, lz=.33, b_pitch=.06)), (.62, dict(rx=-.15, ry=.23, rz=.33, lx=.15, ly=.23, lz=.33)), (1.2, {})],
 "ke_dada": [(0, dict(rx=-.24, ry=.22, rz=.22)), (.28, dict(rx=-.06, ry=.33, rz=.27, k_pitch=.05, k_roll=.06)), (1.1, dict(rx=-.06, ry=.33, rz=.27)), (1.5, {})],
 "garuk": [(0, dict(rx=-.34, ry=.30, rz=.10)), (.30, dict(rx=-.27, ry=.70, rz=-.02, k_roll=.14, k_pitch=.10)), (.48, dict(rx=-.27, ry=.75, rz=-.02, k_roll=.14)), (.66, dict(rx=-.27, ry=.70, rz=-.02, k_roll=.14)), (.84, dict(rx=-.27, ry=.75, rz=-.02, k_roll=.14)), (1.02, dict(rx=-.27, ry=.70, rz=-.02, k_roll=.14)), (1.4, {})],
 "pikir": [(0, dict(rx=-.20, ry=.26, rz=.24)), (.35, dict(rx=-.09, ry=.50, rz=.27, lx=.10, ly=.22, lz=.26, k_roll=.12, k_pitch=-.08, mx=.7, my=.8)), (1.7, dict(rx=-.09, ry=.50, rz=.27, lx=.10, ly=.22, lz=.26, k_roll=.10, mx=.6, my=.8)), (2.1, {})],
 "pinggang": [(0, dict(rx=-.36, ry=.16, rz=.08, lx=.36, ly=.16, lz=.08)), (.30, dict(rx=-.27, ry=.10, rz=.07, lx=.27, ly=.10, lz=.07, bahu=.018, b_pitch=-.05)), (1.8, dict(rx=-.27, ry=.10, rz=.07, lx=.27, ly=.10, lz=.07, b_pitch=-.05)), (2.2, {})],
 "lambai": [(0, dict(rx=-.34, ry=.30, rz=.15)), (.28, dict(rx=-.42, ry=.68, rz=.12, k_roll=-.08)), (.46, dict(rx=-.33, ry=.70, rz=.12)), (.64, dict(rx=-.46, ry=.68, rz=.12)), (.82, dict(rx=-.33, ry=.70, rz=.12)), (1.0, dict(rx=-.44, ry=.68, rz=.12)), (1.4, {})],
 "tepuk_tangan": [(0, dict(rx=-.20, ry=.30, rz=.31, lx=.20, ly=.30, lz=.31))] + [(.2 + i * .13, dict(rx=-.065 if i % 2 == 0 else -.17, ry=.31, rz=.32, lx=.065 if i % 2 == 0 else .17, ly=.31, lz=.32)) for i in range(9)] + [(1.65, {})],
 "angkat_bahu": [(0, dict(rx=-.30, ry=.18, rz=.20, lx=.30, ly=.18, lz=.20, bahu=-.01)), (.24, dict(rx=-.42, ry=.33, rz=.20, lx=.42, ly=.33, lz=.20, bahu=.055, k_roll=.13, alis_n=.6)), (.9, dict(rx=-.41, ry=.31, rz=.20, lx=.41, ly=.31, lz=.20, bahu=.050, k_roll=.13, alis_n=.6)), (1.3, {})],
 "angguk": [(0, dict(k_pitch=-.05)), (.12, dict(k_pitch=.17)), (.30, dict(k_pitch=-.02)), (.46, dict(k_pitch=.13)), (.68, {})],
 "geleng": [(0, dict(k_yaw=.06)), (.12, dict(k_yaw=-.32)), (.34, dict(k_yaw=.32)), (.56, dict(k_yaw=-.26)), (.78, dict(k_yaw=.16)), (.98, {})],
 "kaget": [(0, dict(b_pitch=.07, pipih=.93, turun=.03)), (.10, dict(b_pitch=-.24, k_pitch=-.14, pipih=1.06, bahu=.06, putih=1, alis_n=1.5, rx=-.27, ry=.44, rz=.24, lx=.27, ly=.44, lz=.24, keringat=.5)), (.75, dict(b_pitch=-.16, k_pitch=-.08, bahu=.05, putih=1, alis_n=1.4, rx=-.26, ry=.40, rz=.24, lx=.26, ly=.40, lz=.24, keringat=.8)), (1.0, dict(b_pitch=-.10, bahu=.03, alis_n=1.0, alis_m=.3, rx=-.24, ry=.30, rz=.24, lx=.24, ly=.30, lz=.24)), (1.5, {})],
 "tertawa": [(0, dict(k_pitch=-.10, senyum=1, lid=1, buka_t=.6))] + [(.15 + i * .15, dict(k_pitch=-.18 if i % 2 else -.05, b_pitch=.12 if i % 2 else .04, pipih=.965 if i % 2 else 1.025, bahu=.035 if i % 2 else .01, senyum=1, lid=1, rx=-.11, ry=.17, rz=.29, lx=.11, ly=.17, lz=.29)) for i in range(9)] + [(1.75, dict(senyum=.7)), (2.0, {})],
 "marah": [(0, dict(rx=-.30, ry=.34, rz=.14, lx=.30, ly=.34, lz=.14, b_pitch=-.05)), (.18, dict(rx=-.29, ry=.05, rz=.17, lx=.29, ly=.05, lz=.17, b_pitch=.17, k_pitch=-.05, alis_m=-1, pipih=.97, turun=.02)), (1.1, dict(rx=-.29, ry=.06, rz=.16, lx=.29, ly=.06, lz=.16, b_pitch=.14, alis_m=-1)), (1.5, {})],
 "sedih": [(0, dict(b_pitch=-.02)), (.5, dict(b_pitch=.15, k_pitch=.30, bahu=-.035, rx=-.07, ry=.08, rz=.28, lx=.07, ly=.08, lz=.28, lid=.45, alis_m=.9, senyum=-.8)), (2.2, dict(b_pitch=.14, k_pitch=.28, bahu=-.03, rx=-.07, ry=.08, rz=.28, lx=.07, ly=.08, lz=.28, lid=.4, alis_m=.9, senyum=-.8)), (2.8, {})],
 "mohon": [(0, dict(rx=-.18, ry=.22, rz=.27, lx=.18, ly=.22, lz=.27)), (.28, dict(rx=-.068, ry=.35, rz=.30, lx=.068, ly=.35, lz=.30, b_pitch=.13, alis_m=.9)), (.55, dict(rx=-.068, ry=.31, rz=.32, lx=.068, ly=.31, lz=.32, b_pitch=.17, alis_m=.9)), (.82, dict(rx=-.068, ry=.35, rz=.30, lx=.068, ly=.35, lz=.30, b_pitch=.13, alis_m=.9)), (1.4, dict(rx=-.068, ry=.33, rz=.30, lx=.068, ly=.33, lz=.30, alis_m=.9)), (1.8, {})],
 "genggam": [(0, dict(rx=-.20, ry=.15, rz=.25, lx=.20, ly=.15, lz=.25)), (.3, dict(rx=-.075, ry=.13, rz=.30, lx=.075, ly=.13, lz=.30)), (.9, dict(rx=-.085, ry=.15, rz=.30, lx=.065, ly=.12, lz=.30)), (1.6, dict(rx=-.065, ry=.12, rz=.30, lx=.085, ly=.15, lz=.30)), (2.4, {})],
 "tepuk_dahi": [(0, dict(rx=-.28, ry=.34, rz=.22)), (.2, dict(rx=-.05, ry=.80, rz=.26, k_pitch=.10, lid=1, b_pitch=.05)), (1.0, dict(rx=-.05, ry=.79, rz=.26, k_pitch=.15, lid=1, b_pitch=.07)), (1.4, {})],
 "bisik": [(0, dict(b_pitch=.0)), (.3, dict(rx=-.10, ry=.56, rz=.27, b_pitch=.13, b_roll=-.08, k_roll=-.10, mx=-.7)), (1.8, dict(rx=-.10, ry=.56, rz=.27, b_pitch=.13, b_roll=-.08, k_roll=-.10, mx=.6)), (2.2, {})],
 "acungkan": [(0, dict(rx=-.24, ry=.20, rz=.22)), (.25, dict(rx=-.23, ry=.55, rz=.27, b_pitch=-.04, k_pitch=-.05)), (.55, dict(rx=-.23, ry=.50, rz=.30)), (.85, dict(rx=-.23, ry=.56, rz=.27)), (1.3, dict(rx=-.23, ry=.53, rz=.28)), (1.7, {})],
 "lihat_bawah": [(0, dict(my=-.6)), (.15, dict(k_pitch=.30, my=-1, b_pitch=.05)), (1.4, dict(k_pitch=.28, my=-1, b_pitch=.05)), (1.8, {})],
 "sorak": [(0, dict(turun=.06, pipih=.94, rx=-.30, ry=.10, rz=.0, lx=.30, ly=.10, lz=.0)), (.18, dict(rx=-.34, ry=.80, rz=.08, lx=.34, ly=.80, lz=.08, pipih=1.05, senyum=1, k_pitch=-.12)), (1.2, dict(rx=-.35, ry=.78, rz=.08, lx=.35, ly=.78, lz=.08, senyum=1, k_pitch=-.10)), (1.7, {})],
 "menyapu": [(0, dict(rx=-.05, ry=.34, rz=.30, lx=.12, ly=.16, lz=.31, b_pitch=.16, k_pitch=.12, my=-.7))] + [(.35 + i * .45, dict(rx=-.12 if i % 2 else .02, ry=.34, rz=.29, lx=.02 if i % 2 else .22, ly=.16, lz=.32, b_yaw=-.20 if i % 2 else .20, b_pitch=.17, k_pitch=.13, my=-.7)) for i in range(5)] + [(2.9, {})],
 "mengaduk": [(0, dict(rx=-.10, ry=.26, rz=.33))] + [(.25 + i * .18, dict(rx=-.10 + .06 * np.cos(i * 1.57), ry=.24, rz=.32 + .05 * np.sin(i * 1.57), k_pitch=.16, my=-.6, b_pitch=.07)) for i in range(12)] + [(2.6, {})],
 "makan": [(0, dict(rx=-.12, ry=.20, rz=.32)), (.35, dict(rx=-.04, ry=.53, rz=.29, k_pitch=.08, buka_t=.7)), (.6, dict(rx=-.05, ry=.50, rz=.30, k_pitch=.04)), (.95, dict(rx=-.12, ry=.22, rz=.32, senyum=.5)), (1.5, {})],
 "minum": [(0, dict(rx=-.12, ry=.24, rz=.32)), (.4, dict(rx=-.03, ry=.52, rz=.30, k_pitch=-.16, lid=.8)), (1.3, dict(rx=-.03, ry=.54, rz=.29, k_pitch=-.22, lid=.9)), (1.8, {})],
 "rangkul": [(0, dict(lx=.36, ly=.24, lz=.10)), (.3, dict(lx=.46, ly=.46, lz=.06, b_roll=-.08, k_roll=-.10, senyum=.7)), (2.0, dict(lx=.46, ly=.45, lz=.06, b_roll=-.08, k_roll=-.10, senyum=.7)), (2.4, {})],
 "buang_muka": [(0, dict(k_yaw=.1)), (.25, dict(k_yaw=-.85, b_yaw=-.25, k_pitch=-.06, lid=.7, senyum=-.4)), (1.6, dict(k_yaw=-.8, b_yaw=-.22, lid=.7, senyum=-.4)), (2.0, {})],
}
GESTUR["tunjuk_kiri"] = _kiri(GESTUR["tunjuk"]); GESTUR["satu_tangan_kiri"] = _kiri(GESTUR["satu_tangan"]); GESTUR["tekan_kiri"] = _kiri(GESTUR["tekan"])
BICARA = {"marah": ["tekan", "marah", "tunjuk", "tekan_kiri"], "kesal": ["tekan", "buka_tangan", "pinggang"], "tegas": ["tekan", "acungkan", "tunjuk"], "sedih": ["genggam", "ke_dada", "satu_tangan"], "haru": ["ke_dada", "genggam", "satu_tangan"],
          "gugup": ["garuk", "genggam", "satu_tangan"], "takut": ["mohon", "dua_tangan", "genggam"], "malu": ["garuk", "genggam", "satu_tangan_kiri"], "kaget": ["kaget", "buka_tangan", "dua_tangan"], "bingung": ["angkat_bahu", "pikir", "buka_tangan"],
          "curiga": ["pikir", "tunjuk", "satu_tangan"], "senang": ["buka_tangan", "dua_tangan", "satu_tangan"], "semangat": ["acungkan", "buka_tangan", "tekan", "dua_tangan"], "bangga": ["ke_dada", "pinggang", "acungkan"], "licik": ["bisik", "satu_tangan", "pikir"],
          "pasrah": ["angkat_bahu", "satu_tangan", "genggam"], "malas": ["satu_tangan", "angkat_bahu"], "lembut": ["satu_tangan", "ke_dada", "dua_tangan"]}
UMUM = ["satu_tangan", "dua_tangan", "tekan", "satu_tangan_kiri", "buka_tangan"]


def lunak(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


class Pemain:
    """Seluruh gerak satu tokoh dalam satu scene, dihitung sekali untuk semua frame."""
    def __init__(s, nama, kostum, N, awal, benih):
        s.t = Tokoh(nama, kostum); s.nama = nama; s.N = N; s.u = s.t.u; s.rng = np.random.default_rng(benih)
        s.A = np.zeros((N, len(SAL))); s.emo = np.full(N, 0, object); s.emo[:] = emosi_baku(awal.get("emosi")); s.gest = []
        s.pos0 = np.array(awal.get("pos", [0, 0]), float); s.hadap0 = float(awal.get("yaw", 0)); s.duduk = bool(awal.get("duduk")); s.rebah = bool(awal.get("rebah"))
        s.jalan = []; s.arah = [(0, s.hadap0)]; s.lompat = []; s.lihat = []; s.mulut = np.zeros((N, 3)); s.bicara = np.zeros(N, bool); s.sibuk = np.zeros((N, 2), bool); s.tahan = [awal.get("pegang_kanan"), awal.get("pegang_kiri")]; s.berdiri_t = None; s.langkah = []; s.raih = []

    # --- pijakan
    def susun_kaki(s):
        """Buat rencana telapak: setiap pijakan terkunci di lantai dari mendarat sampai diangkat."""
        T = np.arange(s.N) / FPS; pos = np.tile(s.pos0, (s.N, 1)); yaw = np.full(s.N, s.hadap0); lb = .115 * s.u
        kiri = lambda y: np.array([np.cos(y), -np.sin(y)]); st = [[], []]; cp, cy = s.pos0.copy(), s.hadap0
        sisi = lambda p, y, i, k=1.: p + kiri(y) * (lb if i else -lb) * k
        for i in (0, 1): st[i].append([-9., 1e9, sisi(cp, cy, i), cy + (.12 if i else -.12)])
        ev = sorted([("j", j["t"], j) for j in s.jalan] + [("h", t, y) for t, y in s.arah[1:]], key=lambda e: e[1]); bebas = 0.; s.fase = np.zeros(s.N); s.lari = np.zeros(s.N); s.mundur = np.zeros(s.N)
        s.gaya = [{}, {}]
        def pijak(i, naik, turun, p, y, gy=None): st[i][-1][1] = naik; st[i].append([turun, 1e9, p, y + (.12 if i else -.12) * (.5 if gy else 1)]); s.gaya[i][len(st[i]) - 1] = gy; s.langkah.append((turun, .5))
        for jn, t0, e in ev:
            t0 = max(t0, bebas)
            if jn == "h":
                dy = (e - cy + np.pi) % (2 * np.pi) - np.pi
                if abs(dy) < .02: continue
                n = max(1, int(np.ceil(abs(dy) / .9))); dt = .26; f = 1 if dy > 0 else 0; a, y0 = t0, cy
                for k in range(n):
                    y1 = y0 + dy * (k + 1) / n
                    for q in (f, 1 - f): pijak(q, a, a + dt, sisi(cp, y1, q), y1); a += dt * .8
                w = lunak((T - t0) / (a - t0)); yaw = np.where(T >= t0, y0 + dy * w, yaw); cy = y0 + dy; bebas = a + .1; continue
            tuj = np.array(e["ke"], float); d = tuj - cp; L = np.linalg.norm(d)
            if L < .05: continue
            lr = e.get("lari"); y1 = np.arctan2(d[0], d[1]) if not e.get("mundur") else cy; dy = (y1 - cy + np.pi) % (2 * np.pi) - np.pi; y1 = cy + dy
            pj = (.54 if lr else .35 * e.get("langkah", 1.)) * s.u ** .7; tp = {True: .235}.get(bool(lr), .47 / e.get("cepat", 1.)); n = max(2, int(round(L / pj)));
            if "durasi" in e: tp = max(.22, e["durasi"] / (n + .6))
            lama = (n + .6) * tp; g = np.clip((T - t0) / lama, 0, 1); r = .16 if n > 3 else .28
            prof = lambda x: np.where(x < r, x * x / (2 * r), np.where(x > 1 - r, 1 - r - (1 - x) ** 2 / (2 * r), x - r / 2)) / (1 - r)
            p0 = cp.copy(); y0 = cy; di = d / L; pos = np.where((T >= t0)[:, None], p0 + d * prof(g)[:, None], pos); yaw = np.where(T >= t0, y0 + dy * lunak((T - t0) / min(.45, lama)), yaw)
            f0 = 0 if dy < 0 else 1; duty = .36 if lr else .62
            for k in range(n + 1):
                q = (f0 + k) % 2; c = t0 + (k + .8) * tp; pp = p0 + d * float(prof(np.clip((c - t0) / lama, 0, 1))) if k < n - 0 else tuj; akhir = k >= n - 1
                turun = c - duty * tp; naik = max(st[q][-1][0] + .02, turun - (2 - 2 * duty) * tp, t0 - .02); pijak(q, naik, max(turun, naik + .12), sisi(tuj if akhir else pp, y1, q, 1. if akhir else (.45 if lr else .72)), y1, None if akhir else "lari" if lr else "jalan")
            m = (T >= t0) & (T <= t0 + lama); amp = np.minimum(1, np.minimum((T - t0) / tp, (t0 + lama - T) / tp)).clip(0, 1); s.fase = np.where(m, ((T - t0) / tp - .8) * np.pi + (0 if f0 == 0 else np.pi), s.fase); s.lari = np.where(m, amp * (1 if lr else 0), s.lari); s.jl = getattr(s, "jl", np.zeros(s.N)); s.jl = np.where(m, amp, s.jl)
            cp, cy = tuj, y1; bebas = t0 + lama + .12
            if e.get("hadap") is not None:
                yy = e["hadap"]; dy = (yy - cy + np.pi) % (2 * np.pi) - np.pi; a = t0 + lama - .5 * tp; y0 = cy; yaw = np.where(T >= a, y0 + dy * lunak((T - a) / .5), yaw)
                for q in ((1, 0) if dy > 0 else (0, 1)): pijak(q, max(a, st[q][-1][0] + .06), max(a, st[q][-1][0] + .06) + .24, sisi(cp, y0 + dy, q), y0 + dy); a += .22
                cy = y0 + dy; bebas = a + .15
        s.jl = getattr(s, "jl", np.zeros(s.N)); s.pos, s.yaw, s.st = pos, yaw, st; s.akhir = (cp, cy)

    def telapak(s, i, t):
        """Telapak: tumit mendarat, rata, tumit terangkat bertumpu ujung kaki, mengayun rendah. Titik tumpu terkunci di lantai."""
        S_ = s.st[i]; gy = s.gaya[i].get; H_ = lambda x: float(lunak(np.clip(x, 0, 1)))
        def lepas(k):  # sudut saat ujung kaki meninggalkan lantai, menurut langkah berikutnya
            n = gy(k + 1) if k + 1 < len(S_) else None; return {"jalan": .62, "lari": .75}.get(n, .22 if k + 1 < len(S_) else 0.)
        darat = lambda k: {"jalan": -.30, "lari": -.06}.get(gy(k), 0.)
        for k, (a, b, p, y) in enumerate(S_):
            if t < a:
                a0, b0, p0, y0 = S_[k - 1]; w = float(np.clip((t - b0) / (a - b0), 0, 1)); d = np.linalg.norm(p - p0); g_ = gy(k); m = min(1, d / .3); dy = (y - y0 + np.pi) % (2 * np.pi) - np.pi
                q = .35 * w + .65 * H_(w) if g_ else H_(w); A, Z = lepas(k - 1), darat(k)
                if g_ == "lari": h = (.15 * np.sin(np.pi * w ** .72) ** 1.2) * m; pit = A + (1.15 - A) * H_(w / .28) if w < .28 else 1.15 + (Z - 1.15) * H_((w - .28) / .62)
                elif g_ == "jalan": h = (.030 * np.sin(np.pi * w)) * m; pit = A + (Z - A) * H_(w / .80)
                else: h = .05 * np.sin(np.pi * w); pit = A * (1 - H_(w / .6))
                return p0 + (p - p0) * q, h * s.u, y0 + dy * H_(w), pit, False
            if t <= b:
                L = b - a if b < 1e8 else 1e9; e = t - a; pit = darat(k) * (1 - H_(e / .09))
                if b < 1e8 and a > -1: n = lepas(k); mu = min(.42 * L, .26); pit += n * H_((t - (b - mu)) / mu) ** 1.15
                elif b < 1e8: pit += lepas(k) * H_((t - (b - .14)) / .14)
                return p, 0., y, pit, True
        return p, 0., y, 0., True

    # --- susun semua saluran
    def selesai(s, tokoh_lain, kepala):
        N = s.N; T = np.arange(N) / FPS; A = s.A
        for k, v in ISTIRAHAT.items(): A[:, IX[k]] = v
        for sd, (nm, xx) in enumerate((("r", -1), ("l", 1))):  # memegang benda
            h = s.tahan[sd]
            if h is not None:
                for a, b, jn in h: q = slice(int(a * FPS), int(b * FPS) + 1); A[q, IX[nm + "x"]] = xx * ((.15 if jn == "depan" else .125 if jn == "dua" else .33)); A[q, IX[nm + "y"]] = .20 if jn != "samping" else .10; A[q, IX[nm + "z"]] = .30 if jn != "samping" else .10
        if s.duduk: A[:, IX["rx"]] = -.17; A[:, IX["lx"]] = .17; A[:, IX["ry"]] = A[:, IX["ly"]] = .10; A[:, IX["rz"]] = A[:, IX["lz"]] = .30
        # emosi
        E = np.zeros((N, len(SAL)))
        for e in set(s.emo):
            m = s.emo == e
            for k, v in EMOSI[e].items(): E[m, IX[k]] = v
        A += E
        # perpindahan berat dan tangan kecil saat diam
        ph = s.rng.uniform(0, 6.28, 6); idle = 1 - s.jl
        A[:, IX["b_roll"]] += idle * .022 * np.sin(T * .9 + ph[0]) + s.jl * .0; A[:, IX["b_yaw"]] += idle * .035 * np.sin(T * .63 + ph[1]); A[:, IX["k_roll"]] += idle * .025 * np.sin(T * .8 + ph[2]); A[:, IX["k_pitch"]] += idle * .018 * np.sin(T * 1.1 + ph[3])
        for k, a in (("ry", 4), ("ly", 5)): A[:, IX[k]] += idle * .010 * np.sin(T * 1.3 + ph[a])
        # ayunan lengan dan badan saat jalan
        ay = np.sin(s.fase); r = s.lari; am = s.jl
        A[:, IX["b_pitch"]] += am * (.035 + .15 * r); A[:, IX["k_pitch"]] -= am * .09 * r
        # tatapan: mata dulu, kepala menyusul
        ty, tp_ = np.zeros(N), np.zeros(N); sas = [(0, None)] + sorted(s.lihat, key=lambda e: e[0])
        for j, (t0, q) in enumerate(sas):
            a = int(t0 * FPS); b = int(sas[j + 1][0] * FPS) if j + 1 < len(sas) else N
            if q is None or a >= N: continue
            if isinstance(q, str) and q in kepala: P = kepala[q][a:b]
            else: P = np.tile(np.array(q, float), (min(b, N) - a, 1))
            d = P - np.c_[s.pos[a:b, 0], np.full(len(P), 1.22 * s.u), s.pos[a:b, 1]]; w = np.arctan2(d[:, 0], d[:, 2]) - s.yaw[a:b]; w = (w + np.pi) % (2 * np.pi) - np.pi; w = np.clip(w, -1.25, 1.25); yb = (s.yaw[a:b] + np.pi) % (2 * np.pi) - np.pi; w = w * (1 - .35 * s.jl[a:b]); ty[a:b] = np.where(np.abs(yb) < 1.1, np.clip(yb + .88 * w, -.84, .84) - yb, .88 * w) / .88; tp_[a:b] = -np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))
        A[:, IX["k_yaw"]] += ty * .72; A[:, IX["b_yaw"]] += ty * .16; A[:, IX["k_pitch"]] += np.clip(tp_, -.4, .5) * .7
        lead = np.roll(ty, -4); lead[-4:] = ty[-1]; mata = np.clip((lead) * .55, -1, 1); mp = np.clip(-tp_ * .8, -1, 1)
        # gestur (masuk pegas, jadi otomatis melewati sedikit lalu mapan)
        bt = np.zeros(N)
        for t0, nm, kuat in s.gest:
            g = GESTUR[nm]; ts = [t0 + t for t, _ in g]
            for j, (tt, d) in enumerate(g):
                a = min(N, max(0, int(ts[j] * FPS))); b = min(N, int(ts[j + 1] * FPS)) if j + 1 < len(g) else a
                for k, v in d.items():
                    if k == "buka_t": bt[a:b] = v; continue
                    sd = {"r": 0, "l": 1}.get(k[0]) if k in ("rx", "ry", "rz", "lx", "ly", "lz") else None
                    if sd is not None and s.sibuk[a:b, sd].any() and nm not in ("makan", "minum", "menyapu", "mengaduk", "acungkan"): continue
                    if k in ISTIRAHAT or k in ("putih", "lid"): A[a:b, IX[k]] = v if k != "lid" else np.maximum(A[a:b, IX[k]], v)
                    else: A[a:b, IX[k]] += v * kuat
        for a, b, sd, q in s.raih:  # tangan mengulur untuk memberi, mengambil, menaruh
            m = slice(max(0, int(a * FPS)), min(N, int(b * FPS))); nm = "rl"[sd]
            for k, v in zip("xyz", q): A[m, IX[nm + k]] = v
            A[m, IX["b_pitch"]] += .10
        # lompat
        ls = np.zeros(N)
        for t0, n, h in s.lompat:
            for k in range(n):
                a = t0 + k * .62; m = (T >= a) & (T < a + .16); A[m, IX["turun"]] += .09; A[m, IX["pipih"]] = .92; w = (T - a - .16) / .34; m = (w >= 0) & (w <= 1); ls = np.where(m, 4 * h * w * (1 - w), ls); m = (T >= a + .50) & (T < a + .62); A[m, IX["turun"]] += .08; A[m, IX["pipih"]] = .92; s.langkah.append((a + .5, 1.))
        s.lp = ls
        # pegas orde dua: slow in, slow out, sedikit melewati, lalu mapan
        fq = np.full(len(SAL), 2.6); zt = np.full(len(SAL), .66)
        for k in ("alis_n", "alis_m", "lid", "senyum", "gelombang", "keringat"): fq[IX[k]] = 5.; zt[IX[k]] = .9
        for k in ("rx", "ry", "rz", "lx", "ly", "lz"): fq[IX[k]] = 3.1; zt[IX[k]] = .68
        for k in ("pipih", "turun"): fq[IX[k]] = 4.5; zt[IX[k]] = .55
        for k in ("b_pitch", "b_roll", "b_yaw"): fq[IX[k]] = 2.1; zt[IX[k]] = .62
        fq[IX["putih"]] = 14; zt[IX["putih"]] = 1
        om = 2 * np.pi * fq; x = A[0].copy(); v = np.zeros_like(x); B = np.empty_like(A); h = 1 / FPS / 4
        for i in range(N):
            for _ in range(4): v += h * (om * om * (A[i] - x) - 2 * zt * om * v); x = x + h * v
            B[i] = x
        # siklus jalan dan lari langsung dari fase langkah: lengan berlawanan dengan kaki, bahu berlawanan dengan pinggul
        al = np.sin(s.fase - .22)
        for nm, sg in (("r", 1), ("l", -1)):
            sd = 0 if nm == "r" else 1; bebas = np.ones(N)
            if s.tahan[sd]:
                for a, b, _ in s.tahan[sd]: bebas[int(a * FPS):int(b * FPS) + 1] = .12
            for t0, g_, _ in s.gest:  # gestur menang atas ayunan
                if any(k[0] == nm and k[1:] in ("x", "y", "z") for _, d in GESTUR[g_] for k in d): bebas[max(0, int(t0 * FPS)):int((t0 + GESTUR[g_][-1][0]) * FPS)] *= .25
            bebas = np.convolve(np.pad(bebas, 5, "edge"), np.ones(11) / 11, "valid"); w = am * bebas; q = sg * al; mj = np.maximum(q, 0)
            B[:, IX[nm + "z"]] += w * ((1 - r) * (-.070 + .185 * q) + r * (.045 + .200 * q)); B[:, IX[nm + "y"]] += w * ((1 - r) * (.012 + .055 * mj ** 1.5) + r * (.135 + .10 * q)); B[:, IX[nm + "x"]] += w * (sg * (.02 * (1 - r) + .10 * r) * mj)
        B[:, IX["b_yaw"]] += am * (.10 + .06 * r) * al; B[:, IX["k_yaw"]] -= am * (.085 + .05 * r) * al; B[:, IX["b_roll"]] += am * .030 * np.cos(s.fase); B[:, IX["k_roll"]] -= am * .022 * np.cos(s.fase)
        s.B = B; s.B[:, IX["lid"]] = B[:, IX["lid"]].clip(0, 1)
        # pegas lambat untuk hijab, sarung, kuncir
        dr = np.c_[np.gradient(s.pos[:, 1]) * FPS * np.cos(s.yaw) + np.gradient(s.pos[:, 0]) * FPS * np.sin(s.yaw), np.gradient(B[:, IX["b_yaw"]] + B[:, IX["k_yaw"]] + s.yaw) * FPS, np.gradient(B[:, IX["k_pitch"]] + B[:, IX["b_pitch"]]) * FPS]
        tg = np.c_[np.clip(dr[:, 0] * .10, -.16, .16) + .05 * am * np.sin(s.fase * 2), np.clip(-dr[:, 1] * .02, -.06, .06) + .05 * am * ay, np.clip(dr[:, 0] * .08 - dr[:, 2] * .05, -.14, .14), np.clip(-dr[:, 1] * .05, -.14, .14)]
        x = np.zeros(4); v = np.zeros(4); s.ay = np.empty((N, 4)); w = 2 * np.pi * 1.7
        for i in range(N):
            for _ in range(4): v += h * (w * w * (tg[i] - x) - 2 * .38 * w * v); x = x + h * v
            s.ay[i] = x
        # kedip acak 2 sampai 5 detik
        kd = np.zeros(N); t = s.rng.uniform(.4, 2.4)
        while t < N / FPS:
            i = int(t * FPS)
            for j, q in enumerate((.5, 1, 1, .8, .35)):
                if i + j < N: kd[i + j] = q
            t += s.rng.uniform(2., 4.8) if s.rng.random() > .12 else .32
        kd[B[:, IX["putih"]] > .4] = 0; s.kd = kd; s.mt = np.c_[mata + B[:, IX["mx"]], mp + B[:, IX["my"]]]
        d = np.random.default_rng(3).normal(0, .05, 2)
        s.mt = np.clip(s.mt + d, -1, 1); s.bt = bt

    def pose(s, i):
        b = s.B[i]; g = lambda k: float(b[IX[k]]); t = i / FPS; u = s.u; p = pose_diam(); am, r = s.jl[i], s.lari[i]; f = s.fase[i]
        y = s.lp[i]; kaki, tapak = [], []
        for j in (0, 1):
            q, h, yw, pit, m = s.telapak(j, t); tapak.append(m)
            pv = RX(pit) if pit <= 0 else G(0, 0, .15 * u) @ RX(pit) @ G(0, 0, -.15 * u)
            if pit < 0: pv = G(0, 0, -.09 * u) @ RX(pit) @ G(0, 0, .09 * u)
            kaki.append(G(q[0], h + y, q[1]) @ RY(yw) @ pv)
        bob = am * u * ((1 - r) * (-.001 + .019 * np.cos(2 * f)) + r * (-.012 - .034 * np.cos(2 * f - .25))); lay = am * -.030 * np.cos(f) * u * (1 - .6 * r)
        pg = (PINGGUL - .006 - max(g("turun"), -.02)) * u + bob + y
        X, Z, yaw = s.pos[i, 0] + lay * np.cos(s.yaw[i]), s.pos[i, 1] - lay * np.sin(s.yaw[i]), s.yaw[i]; akar = G(X, 0, Z) @ RY(yaw)
        if not am and not s.duduk:  # badan mengikuti titik tengah kaki, berat berpindah pelan
            sw = .014 * u * np.sin(t * .55 + len(s.nama)); akar = G(sw * np.cos(yaw), 0, -sw * np.sin(yaw)) @ akar
        if s.duduk:
            w = 1. if s.berdiri_t is None else 1 - lunak((t - s.berdiri_t) / .7); hs = .40
            pg = pg * (1 - w) + (hs + .03) * w; mj = akar[:3, 2]; akar = G(*(-mj * .20 * w)) @ akar
            for j in (0, 1): k = kaki[j].copy(); k[:3, 3] += mj * (.10 * w * u) ; kaki[j] = k if s.berdiri_t is None else kaki[j]
        mu = s.mulut[i]; bk = max(float(mu[0]), float(s.bt[i]), .24 if s.emo[i] == "kaget" else 0.)
        p.update(akar=akar, pinggul=pg, pinggul_y=am * -(.13 + .05 * r) * np.sin(f), pinggul_r=am * -.045 * np.cos(f), kaki=kaki, pipih=g("pipih"), napas=1 + .011 * np.sin(t * 1.9 + len(s.nama)), b_yaw=g("b_yaw"), b_pitch=g("b_pitch"), b_roll=g("b_roll"), bahu=g("bahu") + .004 * np.sin(t * 1.9 + len(s.nama)),
                 tangan=[(g("rx"), g("ry"), g("rz")), (g("lx"), g("ly"), g("lz"))], k_yaw=g("k_yaw"), k_pitch=g("k_pitch") + float(mu[2]), k_roll=g("k_roll"), ayun=list(s.ay[i]), lid=g("lid"), kedip=float(s.kd[i]), putih=g("putih"), mata=tuple(s.mt[i]),
                 alis_n=g("alis_n") + .25 * float(mu[2]) * 6, alis_m=float(np.clip(g("alis_m"), -.95, .95)), senyum=g("senyum"), buka=bk, lebar=float(mu[1]) if mu[0] > .02 else .6, gigi=1. if s.emo[i] in ("marah",) and bk > .3 else 0., gelombang=g("gelombang") if bk < .05 else 0., keringat=g("keringat"))
        if s.rebah: p["akar"] = G(X, .52, Z) @ RY(yaw) @ RX(-np.pi / 2) @ G(0, -.2, 0); p["pinggul"] = PINGGUL * u; p["kaki"] = [p["akar"] @ G(sx * .11 * u, .0, .0) for sx in (-1, 1)]; p["tangan"] = [(-.12, .2, .28), (.33, .05, .05)]
        return p, tapak
