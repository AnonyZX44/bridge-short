#!/usr/bin/env python3
"""Mesin render animasi 3D VRIZIURUS: film.json + voice over -> MP4.

  python3 engine/render.py cek FILM.json                 periksa naskah film, audio, tokoh, lokasi
  python3 engine/render.py uji FILM.json [--scene 2]     lembar gambar cepat untuk diperiksa mata
  python3 engine/render.py film FILM.json --batas 200    render penuh; ulangi perintah yang sama sampai muncul SELESAI
Pilihan: --keluar DIR (bawaan: hasil), --mutu tinggi|sedang|draf (bawaan tinggi: 1080x1920 30 fps)"""
import argparse, hashlib, json, math, multiprocessing as mp, os, shutil, subprocess, sys, time
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, str(Path(__file__).resolve().parent))
import benda as Bd, suara as Sr
from dasar import *
from gerak import *
from lokasi import KODE, bangun
import lipsync

MUTU = {"tinggi": (1080, 1920, 2, 16), "sedang": (720, 1280, 2, 18), "draf": (360, 640, 2, 22)}
WSUB = {"Raka": "#FFFFFF", "Dimas": "#FFDE3B", "Kak Sari": "#C9A6FF", "Abah": "#FF9238", "Mamah": "#FF7FBF", "Bu Euis": "#46CDC3", "Lala": "#A8F05A", "Mang Ujang": "#E4A873", "Pak RT": "#5AC878", "Pak Darto": "#78DC8C", "Pak Beni": "#A5BEFF", "Nek Iyah": "#FF6B6B"}
KARTU = 3.0  # detik kartu akhir
LAJU = {"Raka": 2.4, "Dimas": 3.2, "Abah": 2.9, "Bu Euis": 3.0, "Pak Beni": 3.1, "Nek Iyah": 3.1, "Lala": 3.3}


class Salah(Exception): pass


def muat(path):
    p = Path(path).resolve(); f = json.loads(p.read_text(encoding="utf-8")); f["_dir"] = p.parent; e = []
    for n, d in f.get("tokoh_kustom", {}).items(): tambah_kustom(n, d); WSUB[n] = d.get("subtitle", "#FFE9A0")
    ks = {}
    for n, k in f.get("kostum", {}).items():
        try:
            b = nama_baku(n); ks[b] = k
            if k not in K[b]: e.append(f"kostum {k} tidak ada untuk {b} (pilihan: {', '.join(K[b])})")
        except KeyError: e.append(f"tokoh '{n}' tidak ada di database")
    f["_kostum"] = ks; ad = f.get("folder_audio", "."); nomor = set()
    if not f.get("scene"): e.append("tidak ada scene")
    for i, s in enumerate(f.get("scene", []), 1):
        s["_i"] = i; q = f"scene {i}: "
        if s.get("lokasi") not in KODE: e.append(q + f"lokasi '{s.get('lokasi')}' tidak ada (pilihan: {', '.join(KODE)})")
        for t in s.get("tokoh", []):
            try: t["nama"] = nama_baku(t["nama"])
            except KeyError: e.append(q + f"tokoh '{t.get('nama')}' tidak ada di database")
        ada = [t["nama"] for t in s.get("tokoh", [])]
        if not ada: e.append(q + "tidak ada tokoh")
        if len(set(ada)) < len(ada): e.append(q + "tokoh ganda")
        for b in s.get("baris", []):
            try: b["tokoh"] = nama_baku(b["tokoh"])
            except KeyError: e.append(q + f"penutur '{b.get('tokoh')}' tidak ada di database"); continue
            b.setdefault("jenis", "dialog"); no = b.get("no")
            if no in nomor: e.append(q + f"nomor baris {no} ganda")
            nomor.add(no)
            if b["jenis"] == "dialog" and b["tokoh"] not in ada: e.append(q + f"baris {no}: {b['tokoh']} bicara tetapi tidak ada di scene")
            if b.get("audio"):
                b["_f"] = (f["_dir"] / ad / b["audio"])
                if not b["_f"].exists(): e.append(q + f"baris {no}: berkas {b['audio']} tidak ditemukan"); b["_f"] = None
        for a in s.get("aksi", []):
            if a.get("tokoh"):
                try: a["tokoh"] = nama_baku(a["tokoh"])
                except KeyError: e.append(q + f"aksi untuk tokoh '{a['tokoh']}' tidak dikenal"); continue
                if a["tokoh"] not in ada: e.append(q + f"aksi untuk {a['tokoh']} yang tidak ada di scene")
            if a.get("jenis") not in GESTUR and a.get("jenis") not in ("jalan", "lari", "hadap", "lihat", "lompat", "emosi", "berdiri", "ambil", "beri", "taruh", "mundur"): e.append(q + f"aksi '{a.get('jenis')}' tidak dikenal")
        for b in s.get("benda", []):
            if b.get("jenis") not in Bd.JENIS: e.append(q + f"benda '{b.get('jenis')}' tidak dikenal (pilihan: {', '.join(Bd.JENIS)})")
    if e: raise Salah("\n".join("- " + x for x in e))
    return f


def _yaw(a, b):
    d = np.array(b, float) - np.array(a, float); y = math.atan2(d[0], d[1]); return float(np.clip(y, -.80, .80)) if d[1] > -1.2 or abs(d[0]) > .5 else y


class Scene:
    def __init__(s, f, d):
        s.f, s.d = f, d; s.i = d["_i"]; s.kode = d["lokasi"]; nm = [t["nama"] for t in d["tokoh"]]; s.akhir = d is f["scene"][-1]; s.rg = np.random.default_rng(s.i * 77 + 5)
        # waktu baris suara
        t = float(d.get("jeda_awal", .45)); s.br = []; s.tw = {}
        for b in d.get("baris", []):
            if b.get("mulai") is not None: t = max(float(s.waktu(b["mulai"])), 0)
            x = None
            if b.get("_f"):
                x, ok = Sr.potong(Sr.baca(b["_f"]))
                if not ok: raise Salah(f"scene {s.i} baris {b.get('no')}: audio kosong atau hening")
            n = len(b["teks"].split()); L = len(x) / Sr.SR if x is not None else max(.8, n / LAJU.get(b["tokoh"], 2.7) + .15)
            seg = lipsync.rentang((x * 32767).clip(-32767, 32767).astype(int)[::3].tolist(), Sr.SR // 3) if x is not None else [(.05, L - .05)]
            s.br.append(dict(b=b, t=t, L=L, x=x, seg=seg)); s.tw[str(b.get("no"))] = (t, t + L); t += L + float(b.get("jeda", .28))
        s.br_akhir = max([r["t"] + r["L"] for r in s.br] or [0])
        # panjang scene
        ak = sorted(({**a, "_t": s.waktu(a.get("t", 0))} for a in d.get("aksi", [])), key=lambda a: a["_t"]); s.ak = ak
        pp = {q["nama"]: np.array(q.get("pos", [(i - (len(nm) - 1) / 2) * .95, .1]), float) for i, q in enumerate(d["tokoh"])}; tut = 0; q2 = {k: v.copy() for k, v in pp.items()}
        for a in ak:
            if a["jenis"] in ("jalan", "lari", "mundur"):
                L = np.linalg.norm(np.array(a["ke"], float) - q2[a["tokoh"]]); q2[a["tokoh"]] = np.array(a["ke"], float); tut = max(tut, a["_t"] + (L / .62 * .27 if a["jenis"] == "lari" else L / .33 * .46) + .7)
            elif a["jenis"] in GESTUR: tut = max(tut, a["_t"] + GESTUR[a["jenis"]][-1][0] * .8)
            else: tut = max(tut, a["_t"] + .8)
        s.D = float(d["durasi"]) if d.get("durasi") else max(s.br_akhir + float(d.get("jeda_akhir", .55)), tut, 1.6); s.D = max(s.D, s.br_akhir + .1)
        s.Df = s.D + (KARTU if s.akhir else 0); s.N = int(round(s.Df * FPS)); s.n_isi = int(round(s.D * FPS)); s.nm = nm; s._tokoh(d, pp); s._benda(d); s._akting(); s._kamera(d)

    def waktu(s, t):
        """Angka detik, atau 'b7' awal baris 7, 'b7e' akhir baris 7, boleh +/- detik."""
        if isinstance(t, (int, float)): return float(t)
        m = re.fullmatch(r"\s*b0*(\d+)(e?)\s*([+-]\s*[\d.]+)?\s*", str(t))
        if not m or m[1] not in s.tw: raise Salah(f"scene {s.i}: waktu '{t}' tidak dikenal (baris harus ada di scene ini dan sebelum dipakai)")
        return max(0., s.tw[m[1]][1 if m[2] else 0] + float((m[3] or "0").replace(" ", "")))

    def _tokoh(s, d, pp):
        s.P = {}; s.kursi = {q["nama"]: q.get("kursi", True) for q in d["tokoh"]}; tuj = {k: v.copy() for k, v in pp.items()}
        for i, q in enumerate(d["tokoh"]):
            n = q["nama"]; h = q.get("hadap"); dekat = min((k for k in pp if k != n), key=lambda k: np.linalg.norm(pp[k] - pp[n]), default=None)
            if h is None: yaw = _yaw(pp[n], pp[dekat]) * .8 if dekat else 0.
            elif isinstance(h, (int, float)): yaw = math.radians(h)
            elif h == "kamera": yaw = 0.
            else: yaw = _yaw(pp[n], pp[nama_baku(h)])
            s.P[n] = Pemain(n, s.f["_kostum"].get(n), s.N, dict(pos=pp[n], yaw=yaw, emosi=q.get("emosi"), duduk=q.get("duduk"), rebah=q.get("rebah")), s.i * 100 + i)
        for a in s.ak:
            n, j, t = a.get("tokoh"), a["jenis"], a["_t"]; P = s.P.get(n)
            if j in ("jalan", "lari", "mundur"):
                ke = np.array(a["ke"], float); h = a.get("hadap")
                if isinstance(h, (int, float)): h = math.radians(h)
                elif h == "kamera": h = 0.
                elif h: h = _yaw(ke, tuj[nama_baku(h)])
                else:
                    o = min((k for k in tuj if k != n), key=lambda k: np.linalg.norm(tuj[k] - ke), default=None); h = _yaw(ke, tuj[o]) * .85 if o else 0.
                if a.get("terus"): h = None
                P.jalan.append(dict(t=t, ke=ke, lari=j == "lari", mundur=j == "mundur", hadap=h, **{k: a[k] for k in ("durasi", "cepat", "langkah") if k in a})); tuj[n] = ke
            elif j == "hadap": h = a["ke"]; P.arah.append((t, math.radians(h) if isinstance(h, (int, float)) else 0. if h == "kamera" else _yaw(tuj[n], tuj[nama_baku(h)])))
            elif j == "lihat": P.lihat.append((t, s._sasaran(a.get("ke"))))
            elif j == "lompat": P.lompat.append((t, int(a.get("kali", 1)), float(a.get("tinggi", .22))))
            elif j == "emosi": P.emo[int(t * FPS):] = emosi_baku(a.get("nilai"))
            elif j == "berdiri": P.berdiri_t = t
        s.tuj = tuj

    def _sasaran(s, q):
        if q in (None, "bebas"): return None
        if q == "kamera": return (0., 1.3, 6.)
        if isinstance(q, (list, tuple)): return tuple(q) if len(q) == 3 else (q[0], .9, q[1])
        try: return nama_baku(q)
        except KeyError: return "benda:" + q

    def _benda(s, d):
        s.B = []; k = {}
        for i, b in enumerate(d.get("benda", [])):
            b = dict(b, _n=s.i * 50 + i); b.setdefault("id", b["jenis"] if b["jenis"] not in k else f"{b['jenis']}{i}"); di = b.get("di", [0, 0, 1])
            q = dict(b=b, j=b["jenis"], pem=[(0., s._tempat(di))]); k[b["id"]] = q; s.B.append(q)
        for a in s.ak:
            j, t = a["jenis"], a["_t"]
            if j not in ("ambil", "beri", "taruh"): continue
            q = k.get(a.get("benda"))
            if not q: raise Salah(f"scene {s.i}: benda '{a.get('benda')}' tidak ada di daftar benda")
            sd = 1 if a.get("tangan") == "kiri" else 0; dua = Bd.JENIS[q["j"]][0]; ul = lambda n, a0, b0, sd2: [s.P[n].raih.append((a0, b0, e, ((-.12 if e == 0 else .12), .24, .44))) for e in ((0, 1) if dua else (sd2,))]
            if j == "ambil": ul(a["tokoh"], t - .35, t + .25, sd); q["pem"].append((t, (a["tokoh"], sd))); s.efek = getattr(s, "efek", []) + [(t, "desir")]
            elif j == "beri": ke = nama_baku(a["ke"]); s2 = 1 if a.get("tangan_ke") == "kiri" else 0; ul(a["tokoh"], t - .5, t + .30, sd); ul(ke, t - .25, t + .30, s2); q["pem"].append((t, (ke, s2))); s.P[a["tokoh"]].lihat.append((t - .6, ke)); s.efek = getattr(s, "efek", []) + [(t, "desir")]
            else: ul(a["tokoh"], t - .45, t + .15, sd); q["pem"].append((t, tuple(a["di"]))); s.efek = getattr(s, "efek", []) + [(t + .1, "ketuk")]
        for q in s.B:
            dua = Bd.JENIS[q["j"]][0]; pm = q["pem"]
            for i, (t, o) in enumerate(pm):
                if isinstance(o[0], str):
                    b = pm[i + 1][0] if i + 1 < len(pm) else s.Df
                    for e in ((0, 1) if dua else (o[1],)): P = s.P[o[0]]; P.tahan[e] = (P.tahan[e] or []) + [(t, b, "dua" if dua else "samping" if q["j"] in ("rantang", "tas", "tas_seblak", "ember", "sapu") else "depan")]; P.sibuk[int(t * FPS):int(b * FPS), e] = True

    def _tempat(s, di):
        if isinstance(di, str):
            n, _, h = di.partition(":"); n = nama_baku(n)
            if n not in s.P: raise Salah(f"scene {s.i}: benda dipegang {n} yang tidak ada di scene")
            return (n, 1 if h.strip() == "kiri" else 0)
        return tuple(di) if len(di) == 3 else (di[0], 0., di[1])

    def _akting(s):
        """Akting otomatis: gestur di kata yang ditekan, pendengar menoleh dan bereaksi, mulut dari audio."""
        man = {}; isi = {n: [] for n in s.P}
        for a in s.ak:
            if a["jenis"] in GESTUR: s.P[a["tokoh"]].gest.append((a["_t"], a["jenis"], float(a.get("kuat", 1)))); isi[a["tokoh"]].append((a["_t"] - .3, a["_t"] + GESTUR[a["jenis"]][-1][0]))
            if a["jenis"] in ("ambil", "beri", "taruh"): isi[a["tokoh"]].append((a["_t"] - .7, a["_t"] + .5))
            if a["jenis"] == "beri": isi[nama_baku(a["ke"])].append((a["_t"] - .5, a["_t"] + .5))
        terakhir = {n: None for n in s.P}
        for r in s.br:
            b, t0, L = r["b"], r["t"], r["L"]; n = b["tokoh"]
            if b.get("emosi") and n in s.P: a = int(t0 * FPS); s.P[n].emo[max(0, a - 6):] = emosi_baku(b["emosi"])
            if b["jenis"] == "narasi" or n not in s.P: continue
            P = s.P[n]; fr = lipsync.frame(r["seg"], lipsync.viseme(b["teks"]), L); i0 = int(round(t0 * FPS)); P.bicara[i0:i0 + len(fr)] = True
            en = np.array([np.sqrt((r["x"][int(q * Sr.SR / FPS):int((q + 1) * Sr.SR / FPS)] ** 2).mean() + 1e-12) for q in range(len(fr))]) if r["x"] is not None else np.full(len(fr), .1)
            en = np.nan_to_num(en); en = np.clip(en / (np.percentile(en[en > 0], 88) + 1e-9) if (en > 0).any() else en, 0, 1.25)
            BK = {"A": (1., .62), "E": (.62, .82), "I": (.36, .95), "U": (.40, .10), "O": (.72, .28), "MBP": (0., .5), "FV": (.14, .7), "x": (.32, .55), "-": (0., .6)}
            m = np.array([BK[v] for v in fr]); m[:, 0] *= .35 + .75 * en; tutup = np.array([v in ("MBP", "-") for v in fr]); h = m.copy()
            h[1:-1] = .25 * m[:-2] + .5 * m[1:-1] + .25 * m[2:]; h[tutup, 0] = 0; g = np.convolve(en, np.ones(5) / 5, "same"); e = min(s.N, i0 + len(fr)); P.mulut[i0:e, :2] = h[:e - i0]; P.mulut[i0:e, 2] = (np.maximum(g - np.convolve(en, np.ones(19) / 19, "same"), 0) * .16)[:e - i0]
            # puncak tekanan suara -> gestur
            if not b.get("tanpa_gestur"):
                pk = [q for q in range(3, len(g) - 3) if g[q] == g[max(0, q - 9):q + 10].max() and g[q] > .55]; em = P.emo[min(i0 + 3, s.N - 1)]; pil = BICARA.get(em, []) + [u for u in UMUM if u not in BICARA.get(em, [])]; lalu = -9; k = s.rg.integers(0, 2)
                for q in pk or [min(6, len(fr) - 1)]:
                    t = t0 + q / FPS - .22
                    if t - lalu < 1.55 or any(a < t + .9 and t < z for a, z in isi[n]): continue
                    gs = pil[k % min(len(pil), 5)]; k += 1
                    if gs == terakhir[n]: gs = pil[k % len(pil)]; k += 1
                    P.gest.append((max(0, t), gs, .9)); terakhir[n] = gs; lalu = t
            dgr = [o for o in s.P if o != n]
            if dgr: ls = nama_baku(b["ke"]) if b.get("ke") else min(dgr, key=lambda o: np.linalg.norm(s.tuj[o] - s.tuj[n])); P.lihat.append((max(0, t0 - .2), ls))
            for j, o in enumerate(dgr):
                Q = s.P[o]; Q.lihat.append((max(0, t0 + .12 + .13 * j), n)); w = t0 + L * .55 + .2 * j
                for t in (w, t0 + L + .18 + .15 * j):
                    if s.rg.random() < .62 and not any(a < t + .7 and t < z for a, z in isi[o]) and not Q.bicara[min(s.N - 1, int(t * FPS)):min(s.N, int(t * FPS) + 20)].any() and Q.emo[min(s.N - 1, int(t * FPS))] not in ("tidur", "marah", "curiga"): Q.gest.append((t, "angguk", .55 + .3 * s.rg.random()))
        for a in s.ak:  # tatapan manual menang
            if a["jenis"] == "lihat": pass
        for n, P in s.P.items():  # tidak ada tokoh yang mematung: isi jeda panjang dengan gerak kecil sesuai emosi
            sb = sorted([(a, z) for a, z in isi[n]] + [(t - .1, t + GESTUR[g][-1][0]) for t, g, _ in P.gest] + [(c["t"], c["t"] + 2.2 * np.linalg.norm(c["ke"])) for c in P.jalan]) + [(s.D, s.D)]; kini = .5; k = s.rg.integers(0, 3)
            for a, z in sb:
                while a - kini > 2.3:
                    e = P.emo[min(s.N - 1, int(kini * FPS))]
                    if e == "tidur" or P.rebah: break
                    pil = {"sedih": ("lihat_bawah", "genggam"), "malas": ("garuk", "lihat_bawah", "pinggang"), "takut": ("genggam", "buang_muka"), "gugup": ("garuk", "genggam", "buang_muka"), "marah": ("pinggang", "buang_muka"), "bingung": ("garuk", "pikir")}.get(e, ("pinggang", "garuk", "angguk", "pikir")); g = pil[k % len(pil)]; k += 1; P.gest.append((kini + .35, g, .8)); kini += .35 + GESTUR[g][-1][0] + .3
                kini = max(kini, z)
            P.gest.sort(key=lambda q: q[0])
        for P in s.P.values(): P.susun_kaki()
        s.kep = {n: np.c_[P.pos[:, 0], np.full(s.N, (1.28 if not P.duduk else 1.24) * P.u), P.pos[:, 1]] for n, P in s.P.items()}
        for q in s.B:
            o = q["pem"][0][1]; s.kep["benda:" + q["b"]["id"]] = np.tile(np.array(o if not isinstance(o[0], str) else (*s.tuj[o[0]], .8))[[0, 1, 2]] if not isinstance(o[0], str) else np.array([s.tuj[o[0]][0], .75, s.tuj[o[0]][1] + .3]), (s.N, 1))
        for P in s.P.values(): P.selesai(s.P, s.kep)

    # ---- kamera
    def _kamera(s, d):
        km = []
        for c in d.get("kamera", []):
            c = dict(c); c["_t"] = s.waktu(c.get("t", 0)); tg = c.get("target"); tg = [tg] if isinstance(tg, str) else tg or s.nm; c["target"] = [nama_baku(x) if not str(x).startswith("benda:") and "benda:" + str(x) not in s.kep else ("benda:" + str(x)).replace("benda:benda:", "benda:") for x in tg]
            for x in c["target"]:
                if x not in s.kep: raise Salah(f"scene {s.i}: target kamera '{x}' tidak ada di scene")
            km.append(c)
        if not km: km = s._oto()
        km.sort(key=lambda c: c["_t"]); km[0]["_t"] = 0.; s.km = []
        for i, c in enumerate(km): b = km[i + 1]["_t"] if i + 1 < len(km) else s.Df; b > c["_t"] + .05 and s.km.append(s._siap(c, c["_t"], b))

    def _oto(s):
        k = []; D = s.D; jl = [a for a in s.ak if a["jenis"] in ("jalan", "lari")]; b0 = s.br[0]["t"] if s.br else D; ganti = 0
        def tb(t, **c): k.append(dict(c, _t=t)) if not k or t - k[-1]["_t"] > 1.15 else None
        a0 = [a for a in jl if a["_t"] < 1.2]
        if s.kode.startswith("XX"): return [dict(_t=0., shot="MS", target=s.nm, gerak="dolly_in")]
        tb(0., shot="WS", target=s.nm, gerak="ikuti" if a0 else ("dolly_in" if s.i % 2 else "orbit"))
        tawal = min(max(1.9, (a0[0]["_t"] + 1.6) if a0 else 0), max(b0 + 1.4, 1.9)); pola = 0
        for r in s.br:
            b, t, L = r["b"], max(r["t"] - .08, tawal), r["L"]; e = r["t"] + r["L"]; n = b["tokoh"]
            if e - t < .7: continue
            gj = [a for a in jl if t - .3 < a["_t"] < e]
            if gj: tb(gj[0]["_t"] - .1 if gj[0]["_t"] > t + 1.2 else t, shot="MS" if len(s.nm) < 3 else "WS", target=[gj[0]["tokoh"]], gerak="ikuti"); continue
            if b["jenis"] == "narasi" or n not in s.P:
                f = [a["tokoh"] for a in s.ak if t - .4 < a["_t"] < e and a.get("tokoh")]; tg = f[0] if f else (n if n in s.P else s.nm[pola % len(s.nm)])
                tb(t, shot=("MS", "MCU", "WS")[pola % 3], target=[tg] if pola % 3 != 2 else s.nm, gerak=("dolly_in", "orbit", "dolly_out")[pola % 3])
                if e - t > 3.4: tb(t + (e - t) * .52, shot="MCU" if pola % 3 != 1 else "MS", target=[s.nm[(pola + 1) % len(s.nm)]], gerak="dolly_in")
            else:
                lain = [o for o in s.nm if o != n]; j = pola % 4
                if j == 1 and lain: tb(t, shot="OTS", target=[n], dari=min(lain, key=lambda o: np.linalg.norm(s.tuj[o] - s.tuj[n])), gerak="dolly_in")
                elif j == 3 and lain: tb(t, shot="MS", target=[n, min(lain, key=lambda o: np.linalg.norm(s.tuj[o] - s.tuj[n]))], gerak="orbit")
                else: tb(t, shot="MCU" if j == 0 else "CU", target=[n], gerak="dolly_in" if j == 0 else "diam")
                if e - t > 3.0 and lain: tb(t + (e - t) * .58, shot="MCU" if j else "MS", target=[lain[pola % len(lain)]] if pola % 2 == 0 else [n], gerak="dolly_in" if pola % 2 else "diam")
            pola += 1
        if D - s.br_akhir > .9 and s.nm: tb(s.br_akhir + .12, shot="MCU", target=[s.nm[0] if "Raka" not in s.P else "Raka"], gerak="dolly_in")
        return k

    def _siap(s, c, a, b):
        fov = 30.; sh = c.get("shot", "MS").upper(); tg = c["target"]; ia, ib = int(a * FPS), min(s.N, int(math.ceil(b * FPS)))
        P = np.mean([s.kep[t] for t in tg], 0)[ia:ib]; xs = np.array([s.kep[t][ia:ib, 0] for t in tg]); lb = float((xs.max(0) - xs.min(0)).max()); hh = float(np.mean([s.kep[t][ia, 1] for t in tg]))
        H = {"LS": 3.9, "WS": 2.9, "MS": 1.95, "MCU": 1.50, "CU": 1.16, "ECU": .72}.get(sh, 1.5); H = max(H, (lb + (1.12 if sh in ("WS", "LS") else .85 if sh == "MS" else .70)) * 16 / 9) if sh != "ECU" else H; H = min(H, 4.3)
        if len(tg) > 1: P = P.copy(); P[:, 2] = np.max([s.kep[t][ia:ib, 2] for t in tg], 0); lb = float((xs.max(0) - xs.min(0))[-1])
        gr = max(float(np.ptp(s.kep[t][ia:ib, [0, 2]], axis=0).max()) for t in tg)
        if sh == "OTS" and max(gr, *[float(np.ptp(s.kep[n][ia:ib, [0, 2]], axis=0).max()) for n in s.nm]) > .25: sh = "MCU"; c["gerak"] = "ikuti"
        if gr > .5 and len(tg) == 1:
            c["gerak"] = "ikuti"
            if "sudut" not in c and sh in ("CU", "MCU"): sh = "MS"  # tokoh berjalan: kakinya harus terlihat
        H = max(H, (lb + (1.12 if sh in ("WS", "LS") else .85 if sh == "MS" else .70)) * 16 / 9) if len(tg) > 1 and sh != "ECU" else {"MCU": 1.5, "MS": 2.1 if gr > .5 else H}.get(sh, H); H = min(H, 4.3)
        yw = float(np.mean([s.P[t].yaw[min(s.N - 1, (ia + ib) // 2)] for t in tg if t in s.P] or [0])); ti = float(c.get("tinggi", 4 if sh != "WS" else 7)); az = c.get("sudut")
        yc = hh - (.5 - .36) * H if sh not in ("WS", "LS") else .30 * H; D0 = H / 2 / math.tan(math.radians(fov / 2)); m = len(P) // 2
        if sh == "OTS":
            o = nama_baku(c["dari"]) if c.get("dari") else next((n for n in s.nm if n not in tg), None)
            if o is None: sh = "MCU"
            else:
                A_, B_ = s.kep[o][ia + m].copy(), s.kep[tg[0]][ia + m].copy(); v = B_ - A_; v[1] = 0; L = np.linalg.norm(v) + 1e-6; v /= L; sd = np.array([v[2], 0, -v[0]]); sd *= 1 if sd[2] > 0 else -1; p = A_ - v * 1.5 + sd * 1.28 + np.array([0, .14, 0]); lk = B_ + np.array([0, -.20, 0]) - sd * .10
                return dict(a=a, b=b, jenis="OTS", pos=p, lk=lk, v=v, g=c.get("gerak", "dolly_in"), fov=34., n=c)
        if az is None:
            ing = math.degrees(yw) * .72 + (8 if s.i % 2 else -8) * (sh not in ("WS", "LS")); terb = None
            if len(tg) > 1 and np.ptp([s.kep[q][ia, 2] for q in tg]) > 1.5: ing = 0.  # ada yang datang dari jauh: kamera lurus supaya ia tidak keluar gambar
            for dz in (0, 12, -12, 24, -24, 36, -36, 48, -48):
                z = np.clip(ing + dz, -52, 52); q = math.radians(z); C = P[m] + D0 * np.array([math.sin(q), 0, math.cos(q)]); biaya = abs(dz) * .012
                for n in s.nm:
                    if n in tg: continue
                    X = s.kep[n][ia + m]; u = (P[m] - C)[[0, 2]]; Lu = np.linalg.norm(u); u /= Lu; w = (X - C)[[0, 2]]; dp = w @ u; ls = abs(w[0] * u[1] - w[1] * u[0])
                    if .1 < dp < Lu - .15 and ls < .30 + .16 * dp / Lu * H: biaya += 2 - ls
                if terb is None or biaya < terb[0]: terb = (biaya, z)
            az = terb[1]
        return dict(a=a, b=b, jenis=sh, P=P, y=yc, D=D0, az=math.radians(float(az)), el=math.radians(ti), g=c.get("gerak", "dolly_in"), fov=fov, n=c, i0=ia, H=H)

    def kam(s, i):
        t = i / FPS; c = next((c for c in s.km if c["a"] <= t + 1e-6 < c["b"]), s.km[-1]); u = float(np.clip((t - c["a"]) / max(.1, min(c["b"], s.D) - c["a"]), 0, 1)); e = .72 * u + .28 * u * u * (3 - 2 * u); g = c["g"]; dr = np.array([.010 * math.sin(t * .9 + s.i), .008 * math.sin(t * 1.23 + 2), 0])
        if c["jenis"] == "OTS": p = c["pos"] + c["v"] * (.16 * e if g != "diam" else 0) + dr; return dict(pos=p, lihat=c["lk"], fov=c["fov"], fokus=float(np.linalg.norm(c["lk"] - p)), bukaan=1.1)
        W = c["P"]; j = min(max(i - c["i0"], 0), len(W) - 1)
        if "_h" not in c:
            k = np.exp(-.5 * (np.arange(-15, 16) / 6.) ** 2); k /= k.sum(); X = np.pad(W, ((15, 15), (0, 0)), "edge"); c["_h"] = np.stack([np.convolve(X[:, q], k, "valid") for q in range(3)], 1)
        q = c["_h"][j] if g == "ikuti" else c["_h"][0] * .45 + c["_h"][j] * .55; D, az, el, y, off = c["D"], c["az"], c["el"], c["y"], np.zeros(3)
        if g == "dolly_in": D *= 1.09 - .17 * e
        elif g == "dolly_out": D *= .93 + .20 * e
        elif g == "orbit": az += math.radians(-7 + 14 * e)
        elif g in ("pan_kiri", "pan_kanan"): off = np.array([(1 if g == "pan_kiri" else -1) * (.55 - .55 * e) * c["H"] * .55, 0, 0])
        elif g == "tilt_atas": y += -.30 * c["H"] * (1 - e)
        elif g == "tilt_bawah": y += .30 * c["H"] * (1 - e)
        elif g == "crane": el += math.radians(16 * (1 - e)); D *= 1.08 - .1 * e
        elif g == "ikuti": D *= 1.02 - .06 * e
        L = np.array([q[0], y, q[2]]) + off; p = L + D * np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)]) + dr; p[1] = max(p[1], .12)
        return dict(pos=p, lihat=L, fov=c["fov"], fokus=D, bukaan={"CU": 1.5, "MCU": 1.2, "ECU": 1.6, "MS": .8}.get(c["jenis"], .35))

    # ---- satu frame
    def gambar(s, i, W, H, ss):
        A = Adegan(); st, cah = bangun(s.kode, s.d.get("waktu")); A.gabung(st.A); t = i / FPS; tg = {}
        for n, P in s.P.items():
            p, _ = P.pose(i); o = P.t.pasang(A, p); tg[n] = o
            if P.duduk and s.kursi.get(n, True) and (P.berdiri_t is None or t < P.berdiri_t + 60): q = P.pos[0]; y = P.hadap0; m = np.array([math.sin(y), math.cos(y)]) * -.20 * P.u; _kursi(A, q[0] + m[0], q[1] + m[1], y)
        for q in s.B: Bd.pasang(A, q["j"], s._mb(q, t, tg), dict(q["b"], _t=t))
        for x, y, z in st.uap + [tuple(u) for u in s.d.get("uap", [])]:
            for k in range(7): f = (t * .32 + k / 7) % 1; r = .05 + .16 * f; A.tambah(bola(1, 1, 1, 12, 7), G(x + .07 * math.sin(t * 1.3 + k * 2) * (1 + f), y + f * .95, z) @ S(r), "#FFFFFF", flag=TANPA_BAYANG | TANPA_GARIS | POLOS, alfa=.25 if f < .8 and f > .05 else 0.)
        for j, q in st.goyang:
            if j == "kipas": [A.tambah(kotak(.13, .015, .78, .005, 1), G(*q) @ RY(t * 5.5 + k * 2.094) @ G(0, 0, .46) @ RZ(.18), "#F1EDE2", flag=TANPA_BAYANG) for k in range(3)]
        if s.kode[:2] in ("RM", "SK") and s.kode not in ("RM4", "SK1"):  # debu cahaya
            for k in range(14): a = k * 2.399; A.tambah(bola(1, 1, 1, 6, 4), G(1.9 * math.sin(a * 3 + t * .07), .5 + (k * .37 + t * .035) % 1.9, -.6 + 1.7 * math.cos(a * 5 + t * .05)) @ S(.0065), "#FFF4CF", flag=TANPA_BAYANG | TANPA_GARIS | POLOS, alfa=.5)
        k = s.kam(i); c = dict(cah); L = np.array(k["lihat"]); c["pusat"] = (float(L[0]) * .8, .8, float(L[2]) * .6 - .3); cs = next((q for q in s.km if q["a"] <= t + 1e-6 < q["b"]), s.km[-1]); c["jari"] = min(c["jari"], 3.4 if cs["jenis"] in ("CU", "ECU", "MCU") else 4.6 if cs["jenis"] in ("MS", "OTS") else 9); k["benih"] = i % 97; return render(A, k, c, W, H, ss)

    def _mb(s, q, t, tg):
        dua, pg = Bd.JENIS[q["j"]]
        def pos(o):
            if not isinstance(o[0], str): return np.array(o, float), 0.
            y = tg[o[0]]; b = y["badan"]; yw = math.atan2(b[0, 2], b[2, 2])
            if dua: h = (y["tangan0"][:3, 3] + y["tangan1"][:3, 3]) / 2 + b[:3, 2] / np.linalg.norm(b[:3, 2]) * .05
            else: h = y["tangan%d" % o[1]][:3, 3] + (b[:3, 2] / np.linalg.norm(b[:3, 2])) * (.108 if q["j"] in ("buku", "rapor", "kertas", "surat", "amplop", "uang", "hp") else .03 if q["j"] != "sapu" else .02)
            return h - np.array([0, pg, 0]), yw
        i = max(k for k, (a, _) in enumerate(q["pem"]) if a <= t + 1e-6); a, o = q["pem"][i]; p, y = pos(o)
        if i and t - a < .26: p0, y0 = pos(q["pem"][i - 1][1]); w = float(lunak((t - a) / .26)); p = p0 + (p - p0) * w; y = y0 + (y - y0) * w
        q.setdefault("jejak", {})
        return G(*p) @ RY(y + math.radians(q["b"].get("putar", 0))) @ (RZ(.10 * math.sin(t * 2.2)) if q["j"] in ("rantang", "tas", "ember", "tas_seblak") and isinstance(o[0], str) else I()) @ S(q["b"].get("skala", 1))


def _kursi(A, x, z, y):
    M = G(x, 0, z) @ RY(y); c, k = "#C98A48", "#2C2624"
    for a, b, e, w, h, d, q in ((0, .36, 0, .44, .04, .40, c), (0, .68, -.24, .44, .16, .035, c), (0, .52, -.24, .44, .07, .03, c), (-.19, .18, .17, .035, .36, .035, k), (.19, .18, .17, .035, .36, .035, k), (-.19, .38, -.24, .035, .76, .035, k), (.19, .38, -.24, .035, .76, .035, k)): A.tambah(kotak(w, h, d), M @ G(a, b, e), q)


# ---- teks layar
@lru_cache(64)
def _fon(u): return ImageFont.truetype(FONT, u)


@lru_cache(256)
def lapis(isi, W, warna_, label=None, uk=.050, y=.70):
    """Lapisan subtitle/judul RGBA selebar W."""
    H = W * 16 // 9; im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); br = isi.split("\n"); wr = warna_.split("|"); u = int(H * uk)
    while max(d.textlength(b, font=_fon(u)) for b in br) > W * .90: u = int(u * .95)
    yy = H * y - u * 1.18 * len(br) / 2
    for i, b in enumerate(br): d.text((W / 2, yy + i * u * 1.18 + u * .59), b, font=_fon(u), fill=wr[min(i, len(wr) - 1)], anchor="mm", stroke_width=max(2, u // 11), stroke_fill="#1C1418")
    if label: v = int(H * .0165); l = d.textlength(label, font=_fon(v)); h = v * 1.55; d.rounded_rectangle([W / 2 - l / 2 - v * .6, yy - h - v * .15, W / 2 + l / 2 + v * .6, yy - v * .15], v * .35, fill=wr[0]); d.text((W / 2, yy - h / 2 - v * .15), label, font=_fon(v), fill="#1C1418", anchor="mm")
    a = np.asarray(im); r = np.where(a[..., 3].any(1))[0]; q = np.where(a[..., 3].any(0))[0]; return a[r[0]:r[-1] + 1, q[0]:q[-1] + 1], r[0], q[0]


def tempel(im, l, k=1.):
    a, y, x = l; h, w = a.shape[:2]; al = a[..., 3:].astype(np.float32) / 255 * k; z = im[y:y + h, x:x + w]; z[:] = (z * (1 - al) + a[..., :3] * al).astype(np.uint8)


def subtitel(s):
    o = []
    for r in s.br:
        w = re.sub(r"<[^>]*>|\[[^\]]*\]", " ", r["b"]["teks"]).upper().split(); g, c = [], []
        for k in w:
            if c and (len(c) >= 4 or len(" ".join(c + [k])) > 19 or c[-1][-1] in ".?!,"): g.append(c); c = []
            c.append(k)
        if c: g.append(c)
        bb = [sum(len(k) + 1.5 for k in c) + (2.5 if c[-1][-1] in ".?!," else 0) for c in g]; T = sum(bb); vs = [i / 100 for i in range(int(r["L"] * 100)) if any(a <= i / 100 < z for a, z in r["seg"])] or [0, r["L"]]; q = 0; dl = r["b"]["jenis"] == "dialog"; n = r["b"]["tokoh"]
        for i, (c, b) in enumerate(zip(g, bb)): a = vs[min(len(vs) - 1, int(q / T * len(vs)))]; q += b; z = vs[min(len(vs) - 1, int(q / T * len(vs)))] if i < len(g) - 1 else r["L"] + .10; o.append((r["t"] + a, r["t"] + z, " ".join(c).strip(".,"), WSUB.get(n, "#FFFFFF") if dl else "#FFFFFF", n.upper() if dl else None))
    return o


def akhir_frame(f, s, im, i, W):
    H = im.shape[0]; t = i / FPS; im = im.copy()
    if s.akhir and t > s.D - .05 and f.get("kartu_akhir", True):
        k = min(1., (t - s.D + .05) / .5); q = Image.fromarray(im).resize((W // 6, H // 6), Image.BILINEAR).filter(ImageFilter.GaussianBlur(W / 320)).resize((W, H), Image.BICUBIC); b = np.asarray(q, np.float32) * np.array([.42, .34, .50]); im = (im * (1 - k) + b * k).astype(np.uint8)
        nx = f.get("bersambung"); ku = " \n".join([]) ; tempel(im, lapis(("BERSAMBUNG...\n" + nx.upper()) if nx else "TAMAT\n" + f.get("judul", "").upper(), W, "#FFD93B|#FFFFFF", None, .055, .44), k)
        if f.get("kanal"): tempel(im, lapis(f["kanal"], W, "#FFFFFF", None, .022, .56), k)
        return im
    if s.i == 1 and t < 2.6 and f.get("judul") and f.get("judul_layar", True):
        w = f["judul"].upper().split(); m = max(1, (len(w) + 1) // 2); tempel(im, lapis(" ".join(w[:m]) + ("\n" + " ".join(w[m:]) if w[m:] else ""), W, "#FFFFFF|#FFD93B", None, .058, .15), min(1, t * 6, (2.6 - t) * 4))
    if f.get("subtitle", True):
        for a, b, x, c, l in s.sub:
            if a <= t < b: tempel(im, lapis(x, W, c, l)); break
    return im


# ---- proses render
_S = {}
def _bagian(a):
    (k, si, i0, i1, out, W, H, ss, crf, f) = a; s = _S[si]; tmp = out + ".tmp.mp4"; os.environ["OMP_NUM_THREADS"] = "1"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf), "-pix_fmt", "yuv420p", "-threads", "1", "-g", "30", "-video_track_timescale", "15360", tmp], stdin=subprocess.PIPE)
    lalu = None; gerak = []
    for i in range(i0, i1):
        im = s.gambar(i, W, H, ss); kc = im[::H // 80, ::W // 45].astype(np.int16)
        if lalu is not None: gerak.append(float(np.abs(kc - lalu).mean()))
        lalu = kc; p.stdin.write(akhir_frame(_S["f"], s, im, i, W).tobytes())
    p.stdin.close()
    if p.wait(): return k, None
    os.replace(tmp, out); Path(out + ".json").write_text(json.dumps(gerak)); return k, gerak


def siapkan(f):
    ss = []
    for d in f["scene"]: s = Scene(f, d); s.sub = subtitel(s); ss.append(s)
    return ss


def campur(f, ss, out):
    """Voice over di depan, musik dan suasana di belakang, langkah kaki tepat saat telapak mendarat."""
    T = sum(s.N for s in ss) / FPS; n = int(T * Sr.SR) + 1; vo = np.zeros(n); fx = np.zeros(n); r = np.random.default_rng(1); t0 = 0; ps = lambda b, t, x: b.__setitem__(slice(i, i + len(x)), b[(i := int(t * Sr.SR)):i + len(x)] + x[:max(0, n - i)]) if 0 <= int(t * Sr.SR) < n else None
    def taruh(b, t, x):
        i = int(t * Sr.SR)
        if 0 <= i < n: b[i:i + len(x)] += x[:n - i]
    for s in ss:
        for q in s.br:
            if q["x"] is not None: taruh(vo, t0 + q["t"], q["x"])
        a = int(t0 * Sr.SR); m = min(n - a, int(s.N / FPS * Sr.SR)); w = Sr.suasana(s.kode, m, r, (s.d.get("waktu") or ("malam" if s.kode in ("NT1", "NT2") else "")) == "malam"); ft = min(m // 2, 4000); w[:ft] *= np.linspace(0, 1, ft); w[-ft:] *= np.linspace(1, 0, ft); fx[a:a + m] += w
        if f.get("efek", True):
            for P in s.P.values():
                for t, k in P.langkah: taruh(fx, t0 + t, Sr.langkah(.42 * k * (1.5 if k == 1 else 1), r)) if t < s.D else None
                for t, g, _ in P.gest: taruh(fx, t0 + t + .05, Sr.pop() if g == "kaget" else Sr.desir(r)) if g in ("kaget", "tunjuk", "lambai", "sorak", "marah", "menyapu") else None
            for t, j in getattr(s, "efek", []): taruh(fx, t0 + t, Sr.ketuk(r) if j == "ketuk" else Sr.desir(r))
        t0 += s.N / FPS
    mu = Sr.musik(n, f.get("musik", "ceria"), r); e = np.convolve(np.abs(vo[::480]), np.ones(40) / 40, "same"); dk = np.interp(np.arange(n), np.arange(len(e)) * 480, 1 - .62 * np.clip(e / .03, 0, 1)); mu *= dk; q = min(n, int(1.2 * Sr.SR)); mu[-q:] *= np.linspace(1, 0, q)
    x = vo + fx * (.55 + .45 * dk) + mu; x = np.tanh(x * 1.1) / 1.1; tmp = str(out) + ".f32"; x.astype(np.float32).tofile(tmp)
    u = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(Sr.SR), "-ac", "1", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j, _ = json.JSONDecoder().raw_decode(u[u.index("{"):]); g = lambda k: j[k]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(Sr.SR), "-ac", "1", "-i", tmp, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={g('input_i')}:measured_TP={g('input_tp')}:measured_LRA={g('input_lra')}:measured_thresh={g('input_thresh')}:offset={g('target_offset')}:linear=true", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", str(out)], check=True); os.remove(tmp)


def periksa(f, ss, gerak=None):
    """Pemeriksaan mutu yang dihitung dari data gerak, bukan perkiraan."""
    o = {}; gs = 0.; diam = []; tanpa = [r["b"].get("no") for s in ss for r in s.br if r["x"] is None]; jr = 0; bocor = 0; cocok = []
    for s in ss:
        for n, P in s.P.items():
            lp = None
            for i in range(0, s.n_isi):
                q = [P.telapak(j, i / FPS) for j in (0, 1)]
                if lp: gs = max([gs] + [float(np.linalg.norm(q[j][0] - lp[j][0])) for j in (0, 1) if q[j][4] and lp[j][4]])
                lp = q
            jr += sum(e["ke"] is not None for e in P.jalan); bocor += int((P.mulut[~P.bicara, 0] > .01).sum())
            g = np.abs(np.diff(P.B[:s.n_isi, :20], axis=0)).sum(1); d = len(g) and np.convolve(g > .004, np.ones(60) / 60, "valid"); 
            if len(np.atleast_1d(d)) > 1 and d.min() < .05 and P.emo[0] != "tidur": diam.append(f"scene {s.i} {n}")
            for r in s.br:
                if r["b"]["jenis"] == "dialog" and r["b"]["tokoh"] == n and r["x"] is not None:
                    i0 = int(round(r["t"] * FPS)); m = P.mulut[i0:i0 + int(r["L"] * FPS), 0] > .02; v = np.array([any(a - .05 <= q / FPS < z + .05 for a, z in r["seg"]) for q in range(len(m))]); cocok.append(float((m <= v).mean()))
    o["geser_kaki_saat_menapak_m"] = round(gs, 5); o["perpindahan_jalan_lari"] = jr; o["mulut_bergerak_tanpa_suara_frame"] = bocor; o["mulut_hanya_saat_bersuara_persen"] = round(100 * float(np.mean(cocok)), 1) if cocok else None; o["tokoh_diam_lebih_2_detik"] = diam; o["baris_tanpa_audio"] = tanpa
    o["jumlah_shot"] = sum(len(s.km) for s in ss); o["shot_kamera_diam_persen"] = round(100 * sum(c["g"] == "diam" for s in ss for c in s.km) / max(1, o["jumlah_shot"])); o["ukuran_shot"] = sorted({c["jenis"] for s in ss for c in s.km})
    if gerak is not None: g = np.array(gerak); o["frame_beku_persen"] = round(100 * float((g < .02).mean()), 2)
    ms = []
    if gs > .002: ms.append("kaki bergeser saat menapak")
    if bocor: ms.append("mulut bergerak tanpa suara")
    if diam: ms.append("ada tokoh diam terlalu lama")
    if o["shot_kamera_diam_persen"] > 45: ms.append("terlalu banyak kamera diam")
    if o.get("frame_beku_persen", 0) > 3: ms.append("ada frame beku")
    o["catatan"] = ms; o["lulus"] = not ms; return o


def main():
    for x in ("ffmpeg", "ffprobe"):
        if not shutil.which(x): print(f"TAHAP GAGAL: {x} tidak ada di lingkungan ini"); return 2
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("mode", choices=["cek", "uji", "film"]); ap.add_argument("film"); ap.add_argument("--keluar", default="hasil"); ap.add_argument("--mutu", default="tinggi", choices=MUTU); ap.add_argument("--batas", type=float, default=200); ap.add_argument("--scene", type=int); a = ap.parse_args(); T0 = time.time()
    try: f = muat(a.film); ss = siapkan(f)
    except Salah as e: print("PERLU DIPERBAIKI:\n" + str(e)); return 1
    except json.JSONDecodeError as e: print(f"PERLU DIPERBAIKI: JSON salah di baris {e.lineno}: {e.msg}"); return 1
    except KeyError as e: print(f"PERLU DIPERBAIKI: ada isian yang kurang atau nama yang tidak dikenal: {e}"); return 1
    tot = sum(s.N for s in ss) / FPS; nb = sum(len(s.br) for s in ss); hl = [r["b"].get("no") for s in ss for r in s.br if r["x"] is None]
    print(f"{len(ss)} scene, {nb} baris, durasi {tot:.1f} detik" + (f", TANPA AUDIO: baris {hl}" if hl else (", audio lengkap" if nb else ", tanpa dialog")))
    if tot > 305: print("PERLU DIPERBAIKI: durasi lebih dari 5 menit. Pecah menjadi beberapa bagian."); return 1
    out = Path(a.keluar); out.mkdir(parents=True, exist_ok=True)
    if a.mode == "cek":
        t = 0
        for s in ss: print(f"scene {s.i} {s.kode} {t:.1f}-{t + s.D:.1f}s | {', '.join(s.nm)} | baris {', '.join(str(r['b'].get('no')) for r in s.br) or '-'} | shot {' > '.join(c['jenis'] + ':' + c['g'] for c in s.km)}"); t += s.N / FPS
        q = periksa(f, ss); print(json.dumps(q, ensure_ascii=False, indent=1)); return 0
    if a.mode == "uji":
        W, H = 300, 533; c = []
        for s in ss:
            if a.scene and s.i != a.scene: continue
            for k in s.km:
                for u in ((.25, .8) if not a.scene else (.1, .35, .6, .9)): i = min(s.n_isi - 1, int((k["a"] + (min(k["b"], s.D) - k["a"]) * u) * FPS)); im = Image.fromarray(akhir_frame(f, s, s.gambar(i, W, H, 2), i, W)); ImageDraw.Draw(im).text((5, 4), f"{s.i} {i / FPS:.1f}s {k['jenis']}", fill="red", font=_fon(16)); c.append(im)
        c = c[:48]; k = 8; g = Image.new("RGB", (W * min(k, len(c)), H * math.ceil(len(c) / k)))
        for i, im in enumerate(c): g.paste(im, (i % k * W, i // k * H))
        g.save(out / "uji.jpg", quality=88); print("LEMBAR UJI:", out / "uji.jpg"); return 0
    W, H, sup, crf = MUTU[a.mutu]; sidik = hashlib.md5(json.dumps({k: v for k, v in f.items() if not k.startswith("_")}, default=str, sort_keys=True).encode() + b"".join(p.read_bytes() for p in sorted(DI.glob("*.py")) + [DI / "raster.c"]) + a.mutu.encode() + str(f["_kostum"]).encode() + b"".join(str(r["b"]["_f"].stat().st_size).encode() for s in ss for r in s.br if r["b"].get("_f"))).hexdigest()[:10]
    pot = out / f"potongan_{sidik}"; pot.mkdir(exist_ok=True); _S["f"] = f; kerja = []; semua = []
    for s in ss:
        _S[s.i] = s
        for i in range(0, s.N, 30): p = str(pot / f"{len(semua):04d}.mp4"); semua.append(p); Path(p + ".json").exists() or kerja.append((len(semua) - 1, s.i, i, min(s.N, i + 30), p, W, H, sup, crf, None))
    if kerja:
        from dasar import pustaka; pustaka(); ss[0].gambar(0, 90, 160, 1); n = len(kerja); sel = 0; q = mp.get_context("fork").Pool(max(1, os.cpu_count() or 1), maxtasksperchild=12); it = q.imap_unordered(_bagian, kerja); lama = 0.
        try:
            for k, g in it:
                if g is None: print("TAHAP GAGAL: ffmpeg gagal menulis potongan", k); q.terminate(); return 2
                sel += 1; el = time.time() - T0
                if el + el / sel * 1.5 > a.batas and sel < n: break
        finally: q.terminate(); q.join()
        sisa = sum(not Path(p + ".json").exists() for p in semua)
        if sisa: print(f"LANJUTKAN: {len(semua) - sisa}/{len(semua)} detik selesai, perkiraan sisa {sisa * (time.time() - T0) / sel / 60:.1f} menit. Jalankan perintah yang sama lagi."); return 3
    print("Menggabungkan dan mencampur audio..."); campur(f, ss, pot / "audio.wav"); (pot / "daftar.txt").write_text("".join(f"file '{Path(p).name}'\n" for p in semua))
    nm = re.sub(r"[^\w]+", "-", f.get("judul", "video")).strip("-").lower() or "video"; mp4 = out / f"{nm}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(pot / "daftar.txt"), "-i", str(pot / "audio.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(mp4)], check=True)
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate,nb_frames,duration", "-of", "json", str(mp4)], capture_output=True, text=True).stdout); v = next(x for x in pr["streams"] if x["codec_type"] == "video"); au = next(x for x in pr["streams"] if x["codec_type"] == "audio")
    q = periksa(f, ss, [x for p in semua for x in json.loads(Path(p + ".json").read_text())]); dv, da = float(v["duration"]), float(au["duration"]); q["selisih_audio_video_detik"] = round(abs(dv - da), 3)
    if abs(dv - da) > .1: q["lulus"] = False; q["catatan"].append("panjang audio dan video berbeda")
    lap = dict(berkas=str(mp4), status="FINAL" if not hl else "PRATINJAU TANPA VOICE OVER LENGKAP", durasi_detik=round(dv, 2), resolusi=f"{v['width']}x{v['height']}", fps=v["r_frame_rate"], jumlah_scene=len(ss), pemeriksaan=q, scene=[dict(no=s.i, lokasi=s.kode, tokoh=s.nm, detik=round(s.N / FPS, 2), shot=len(s.km)) for s in ss]); (out / f"{nm}-laporan.json").write_text(json.dumps(lap, ensure_ascii=False, indent=1))
    n = 24; g = []
    for k in range(n): r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{(k + .5) / n * dv:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf", "scale=225:400", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout; len(r) == 270000 and g.append(np.frombuffer(r, np.uint8).reshape(400, 225, 3))
    g += [np.zeros((400, 225, 3), np.uint8)] * (n - len(g)); Image.fromarray(np.vstack([np.hstack(g[k:k + 8]) for k in (0, 8, 16)])).save(out / f"{nm}-lembar.jpg", quality=88)
    print("SELESAI:", mp4); print(json.dumps({k: v for k, v in lap.items() if k != "scene"}, ensure_ascii=False, indent=1)); return 0


if __name__ == "__main__": sys.exit(main())
