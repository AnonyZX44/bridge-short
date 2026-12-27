"""Model 3D pemeran VRIZIURUS. Bentuk dan warna mengikuti references/character-bible.md. JANGAN diubah per cerita."""
from dasar import *

HITAM = "#241B16"
# tinggi relatif Raka=1
D = {
 "Raka": dict(t=1.0, kulit="#E09A55", rambut="raka", cr=HITAM),
 "Dimas": dict(t=.97, kulit="#A8703E", rambut="dimas", cr=HITAM, kacamata="bulat"),
 "Kak Sari": dict(t=.93, kulit="#E0A05F", hijab="#DB8E86", mata=.32),
 "Abah": dict(t=1.05, kulit="#C97A38", rambut="abah", cr="#4A3D33", kumis="#1E1512", gemuk=1.13),
 "Mamah": dict(t=.87, kulit="#EDA25F", hijab="#9FD6B2"),
 "Bu Euis": dict(t=.97, kulit="#CF7F47", hijab="#2B4385", hijab2="#A9A6C8", kacamata="tipis", alis=-.28),
 "Pak Darto": dict(t=1.0, kulit="#D09A66", rambut="darto", cr="#2A211C", cr2="#8D8883", panjang=1.10, ramping=.90),
 "Pak RT": dict(t=1.0, kulit="#DB8C4B", rambut="pakrt", cr="#251B15", kumis="#1E1512", gemuk=1.08),
 "Mang Ujang": dict(t=.93, kulit="#C27845", rambut="ujang", cr="#B9B4AC", kumis="#F0EBE2", calis="#8B8178"),
 "Pak Beni": dict(t=.97, kulit="#C98A5C", rambut="beni", cr="#A39D96", kumis="#F0EBE2", calis="#6E625A"),
 "Nek Iyah": dict(t=.83, kulit="#D88E56", hijab="#A3BC8D", hijab2="#F2EFE6", calis="#F0EBE2", bungkuk=.10),
 "Lala": dict(t=.68, kulit="#D39A63", rambut="lala", cr=HITAM, besar=1.12),
 "Bima": dict(t=1.0, kulit="#7E4E2E", rambut="dimas", cr=HITAM),
 "Nadia": dict(t=.95, kulit="#D59A62", hijab="#EFEAE0"),
 "Warga Merah": dict(t=1.0, kulit="#8A5632", rambut="dimas", cr=HITAM),
 "Anak Hijau": dict(t=.86, kulit="#B87A45", rambut="dimas", cr=HITAM),
 "Siswa": dict(t=.98, kulit="#C98A50", rambut="raka", cr=HITAM),
 "Siswi": dict(t=.94, kulit="#B97A48", hijab="#EFEAE0"),
}
SEK = dict(atas="#ECE4D2", kerah="#F6F0E2", bawah="#8D8A88", sepatu="#26211F", nama=1, badge=1, celana="panjang")
K = {
 "Raka": {"A": dict(atas="#96938F", tudung="#A5A29D", panel="#E8412A", bawah="#2B2725", celana="pendek", sepatu="#28345E", sandal=1, lengan="panjang"),
          "B": SEK, "C": dict(atas="#D5392E", rompi="#B9CF1E", bawah="#3B3B52", celana="panjang", sepatu="#A89D90"),
          "D": dict(atas="#EFE6D2", kerah="#F6F0E2", bawah="#7C7772", bawah2="#2E2A28", pola_b=1, sarung=1, sepatu="#4AA39A", lengan="panjang", peci=1),
          "E": dict(atas="#8FB6D8", kerah="#A5C6E2", bawah="#2F3A5C", celana="panjang", sepatu="#EFEAE0")},
 "Dimas": {"A": dict(atas="#FAD410", bawah="#2F4699", celana="pendek", sepatu="#2B3A6B", sandal=1, punggung="7"), "B": SEK,
           "C": dict(atas="#FAD410", rompi="#F2701D", bawah="#2F4699", celana="pendek", sepatu="#2B3A6B", sandal=1)},
 "Kak Sari": {"A": dict(atas="#79836A", bawah="#2A2C40", celana="panjang", sepatu="#5B3A24", lengan="panjang", panjang=1),
              "B": dict(atas="#8D74A0", bawah="#2A2C40", celana="panjang", sepatu="#5B3A24", lengan="panjang")},
 "Abah": {"A": dict(atas="#DDCBA0", kerah="#EADBB6", kancing=1, bawah="#2A2628", celana="panjang", sepatu="#26211F"),
          "B": dict(atas="#8DAFCB", kerah="#A2BFD6", kancing=1, bawah="#3E7A55", bawah2="#274E38", pola_b=1, sarung=1, sepatu="#5B3A24", peci=1),
          "C": dict(atas="#F1ECE1", celemek="#7296B4", bawah="#3E7A55", bawah2="#274E38", pola_b=1, sarung=1, sepatu="#5B3A24", peci=1, lengan="buntung"),
          "D": dict(atas="#F1ECE1", bawah="#2E3557", celana="panjang", sepatu="#EFEAE0", lengan="buntung")},
 "Mamah": {"A": dict(atas="#C5603F", bawah="#EFA968", bawah2="#D8432F", pola_b=5, sarung=1, sepatu="#8A3B2A", lengan="panjang", jam="#D9A93A"),
           "B": dict(atas="#2F5C46", atas2="#C8402F", pola_a=5, bawah="#7F96A8", sarung=1, sepatu="#8A3B2A", lengan="panjang")},
 "Bu Euis": {"A": dict(atas="#6E3C10", atas2="#D59A2C", pola_a=3, bawah="#2B2628", sarung=1, rok=1, sepatu="#4A2E1E", lengan="panjang", jam="#D9A93A")},
 "Pak Darto": {"A": dict(atas="#EE6A10", kerah="#F4EEE0", bawah="#27232A", celana="panjang", sepatu="#EFEAE0", lengan="panjang", strip="#F4EEE0", peluit="#1E1A1A", jam="#1E1A1A")},
 "Pak RT": {"A": dict(atas="#5E3614", atas2="#E8A02C", pola_a=2, bawah="#2A2628", celana="panjang", sepatu="#5B3424", lengan="pendek")},
 "Mang Ujang": {"A": dict(atas="#8A6238", atas2="#A27B4C", pola_a=1, bawah="#C93A2B", bawah2="#1F6B3E", pola_b=1, sarung=1, sepatu="#4A3222", lengan="panjang"),
                "B": dict(atas="#345A94", atas2="#1D2A4E", pola_a=1, bawah="#3B3B52", celana="panjang", sepatu="#4A3222", lengan="panjang"),
                "C": dict(atas="#7A5638", rompi="#8C9468", bawah="#5A7FA8", bawah2="#2D466E", pola_b=1, sarung=1, sepatu="#4A3222", lengan="panjang")},
 "Pak Beni": {"A": dict(atas="#2A3360", atas2="#EAD9B4", pola_a=4, kancing=1, bawah="#26222A", celana="panjang", sepatu="#3E281C", lengan="panjang", topi="#6E8038"),
              "B": dict(atas="#7F9BB5", rompi="#B9CF1E", bawah="#26222A", celana="panjang", sepatu="#3E281C", lengan="panjang", topi="#6E8038")},
 "Nek Iyah": {"A": dict(atas="#EE97A6", bawah="#F3A3B4", bawah2="#D2413F", pola_b=5, sarung=1, sepatu="#6B442C", lengan="panjang")},
 "Lala": {"A": dict(atas="#F49AC0", bawah="#4A74AE", celana="pendek", sepatu="#F4EFE6", overall="#4A74AE", bintang=1)},
 "Bima": {"A": SEK, "B": SEK}, "Nadia": {"A": dict(SEK, lengan="panjang", sarung=1, rok=1), "B": dict(SEK, lengan="panjang", sarung=1, rok=1)},
 "Siswa": {"A": SEK, "B": SEK}, "Siswi": {"A": dict(SEK, lengan="panjang", sarung=1, rok=1), "B": dict(SEK, lengan="panjang", sarung=1, rok=1)},
 "Warga Merah": {"A": dict(atas="#C9452F", kerah="#D65A42", bawah="#3A4B78", celana="panjang", sepatu="#4A3222")},
 "Anak Hijau": {"A": dict(atas="#37A05A", bawah="#2F4699", celana="pendek", sepatu="#2B3A6B", sandal=1)},
}
BAWAAN = {n: next(iter(k)) for n, k in K.items()}
ALIAS = {"sari": "Kak Sari", "euis": "Bu Euis", "darto": "Pak Darto", "rt": "Pak RT", "ujang": "Mang Ujang", "beni": "Pak Beni", "iyah": "Nek Iyah", "ibu": "Mamah", "mama": "Mamah", "ayah": "Abah", "bapak": "Abah"}


def nama_baku(n):
    s = "".join(c for c in n.lower() if c.isalnum())
    for k in D:
        if k.lower().replace(" ", "") == s: return k
    for a, k in ALIAS.items():
        if s.endswith(a): return k
    raise KeyError(n)


def tambah_kustom(nama, d):
    """Tokoh milik pengguna: {'dasar':'Raka','kulit':..,'rambut':..,'kostum':{...}}."""
    b = nama_baku(d.get("dasar", "Raka")); D[nama] = {**D[b], **{k: v for k, v in d.items() if k not in ("dasar", "kostum")}}; D[nama] = {k: v for k, v in D[nama].items() if v is not None}
    if D[nama].get("hijab") is None and "rambut" not in D[nama]: D[nama].update(rambut="dimas", cr=D[nama].get("cr", HITAM))
    if "cr" not in D[nama]: D[nama]["cr"] = HITAM
    if D[nama].get("rambut") == "darto" and "cr2" not in D[nama]: D[nama]["cr2"] = D[nama]["cr"]
    K[nama] = {"A": {k: v for k, v in {**K[b][BAWAAN[b]], **d.get("kostum", {})}.items() if v is not None}}; BAWAAN[nama] = "A"


def gelap(c, f=.62): c = warna(c); return tuple(x * f for x in c)
def terang(c, f=.25): c = warna(c); return tuple(x + (1 - x) * f for x in c)

# ukuran dasar (meter, Raka 1,60)
HL, BAHU, PINGGUL = 1.03, .90, .43
TORSO = ((0., .185, .165, 2.6, 0.), (.05, .245, .215, 2.5, .005), (.16, .275, .245, 2.4, .012), (.30, .262, .232, 2.4, .008), (.43, .225, .195, 2.4, 0.), (.52, .165, .150, 2.2, 0.), (.575, .10, .10, 2., 0.))
JAS = ((-.13, .285, .255, 2.6, .005),) + TORSO[1:]
ROK = ((-.36, .225, .205, 2.6, 0.), (-.30, .235, .212, 2.6, 0.), (-.12, .255, .232, 2.5, .005), (.06, .252, .222, 2.5, .005))
CAPE = ((-.20, .335, .30, 2.7, .015), (-.10, .315, .285, 2.6, .015), (.02, .265, .25, 2.5, .01), (.13, .215, .215, 2.6, 0.), (.22, .20, .20, 2.8, 0.))


class Tokoh:
    def __init__(s, nama, kostum=None):
        s.nama = nama; s.d = d = D[nama]; kk = K[nama]; s.k = k = kk.get(kostum or BAWAAN[nama], kk[BAWAAN[nama]])
        s.u = d["t"]; s.gem = d.get("gemuk", 1.) * (.94 if d.get("ramping") else 1); s.gid = (list(D).index(nama) + 1) * 100 + 200000
        s.hw, s.hh, s.hd = .425 * d.get("ramping", 1) * d.get("besar", 1), .50 * d.get("panjang", 1) * d.get("besar", 1), .40 * d.get("besar", 1)
        s.kerudung = "hijab" in d; s.lengan = k.get("lengan", "pendek"); s.sarung = k.get("sarung")
        s.zt = permukaan(JAS if k.get("panjang") else TORSO)
        if k.get("nama"): s.txn = teks(nama.split()[-1].upper(), "#1C1A1C", "#F5F0E0", 256, 80)

    # ---- satu frame
    def pasang(s, A, p):
        """p: pose hasil gerak.py (dict). Mengembalikan matriks penting (dunia)."""
        d, k, u = s.d, s.k, s.u; g = s.gid; kul = d["kulit"]; Fg = TEPI
        akar = p["akar"] @ S(u); out = {}
        def T(m, M, c, gr, **kw): kw.setdefault("flag", 0); kw["flag"] |= Fg; A.tambah(m, M, c, grup=g + gr, **kw)
        # kaki (posisi telapak dari gerak.py, ruang dunia)
        pgl = akar @ G(0, p["pinggul"] / u, 0) @ RY(p["pinggul_y"]) @ RZ(p["pinggul_r"])
        iv = np.linalg.inv
        for i, sx in ((0, -1), (1, 1)):
            F = p["kaki"][i]; hip = (pgl @ np.array([sx * .105, 0, 0, 1]))[:3]; ank = (F @ np.array([0, .085 * u, -.03 * u, 1]))[:3]
            fz = F[:3, 2] * [1, 0, 1]; fz = fz / (np.linalg.norm(fz) + 1e-9); maju = (fz + 2 * akar[:3, 2] / u) / 3; lt = ank - hip; L = np.linalg.norm(lt); a = .20 * u; b = .185 * u; Lc = min(L, (a + b) * .999)
            e = lt / L; q = (a * a - b * b + Lc * Lc) / (2 * Lc); h = np.sqrt(max(a * a - q * q, 0)); pl = maju - e * maju.dot(e); pl /= np.linalg.norm(pl) + 1e-9
            lut = hip + e * q * (L / Lc) + pl * h
            cel = k["bawah"]; pj = k.get("celana") == "panjang" or k.get("rok")
            paha, betis = s._ruas(hip, lut, maju), s._ruas(lut, ank, maju)
            if not s.sarung:
                T(loft(((-.02, .098, .10, 2.3, 0.), (.10, .100, .10, 2.3, 0.), (.225, .088, .09, 2.3, 0.)), 16, 2), paha, cel, 1 + i, kilap=.25 if pj else 0)
            if pj and not s.sarung: T(loft(((-.03, .086, .09, 2.3, 0.), (.09, .094, .096, 2.3, 0.), (.17, .090, .094, 2.3, 0.), (.205, .084, .088, 2.3, 0.)), 16, 2), betis, cel, 1 + i, kilap=.25)
            else: T(loft(((-.02, .066, .07, 2., 0.), (.10, .068, .072, 2., 0.), (.21, .058, .062, 2., 0.)), 14, 2), betis, kul, 3 + i)
            Fu = F @ S(u)
            if k.get("sandal"):
                T(kotak(.150, .085, .235, .042, 3), Fu @ G(0, .062, .035), kul, 5 + i); T(kotak(.165, .030, .262, .014, 2), Fu @ G(0, .015, .035), k["sepatu"], 7 + i)
                T(kotak(.030, .022, .12, .01, 1), Fu @ G(-.03, .108, .085) @ RY(.45) @ RX(.25), k["sepatu"], 9 + i); T(kotak(.030, .022, .12, .01, 1), Fu @ G(.03, .108, .085) @ RY(-.45) @ RX(.25), k["sepatu"], 9 + i)
            else:
                T(kotak(.170, .125, .275, .058, 4), Fu @ G(0, .068, .038), k["sepatu"], 5 + i, kilap=.5 if warna(k["sepatu"])[0] < .3 else 0)
                T(kotak(.176, .028, .285, .013, 2), Fu @ G(0, .014, .038), gelap(k["sepatu"], .75), 7 + i)
        # badan
        sq = p["pipih"]; bdn = pgl @ G(0, 0, 0) @ RY(p["b_yaw"]) @ RX(p["b_pitch"] + d.get("bungkuk", 0)) @ RZ(p["b_roll"]) @ S(s.gem * (2 - sq) ** .5 * 1., sq * p["napas"], s.gem * (2 - sq) ** .5 * p["napas"])
        out["badan"] = bdn; R = JAS if k.get("panjang") else TORSO; ps = dict(pola=k.get("pola_a", 0), c2=k.get("atas2"), skala={1: 6.5, 2: 13, 3: 17, 4: 15, 5: 10}.get(k.get("pola_a", 0), 1))
        T(loft(R, 32, 4), bdn, k["atas"], 11, **ps)
        if s.sarung:
            ay = p["ayun"]; T(loft(ROK, 32, 3, True, .035 if k.get("rok") else .02, 8), pgl @ RX(ay[0]) @ RZ(ay[1]) @ S(s.gem, 1, s.gem), k["bawah"], 12, c2=k.get("bawah2"), pola=k.get("pola_b", 0), skala={1: 5.5, 5: 8}.get(k.get("pola_b"), 1), flag=PUTAR if k.get("pola_b") == 1 else 0, kilap=.12 if k.get("rok") and warna(k["bawah"])[0] < .3 else 0, ps=(1, 1, 1) if k.get("pola_b") != 1 else (1, .75, 1))
        elif not k.get("panjang"): T(loft(((-.055, .20, .185, 2.6, 0.), (.0, .235, .21, 2.6, 0.), (.05, .245, .216, 2.6, 0.)), 24, 2), pgl @ S(s.gem, 1, s.gem), k["bawah"], 12)
        s._detail(T, bdn)
        # lengan
        up = p["bahu"]
        for i, sx in ((0, -1), (1, 1)):
            sh = np.array([sx * .235, .425 + up, 0., 1]); tg = np.array([*p["tangan"][i], 1.]); a, b = .175, .165
            v = tg[:3] - sh[:3]; L = np.linalg.norm(v); Lc = min(max(L, .06), (a + b) * .998); e = v / (L + 1e-9); q = (a * a - b * b + Lc * Lc) / (2 * Lc); h = np.sqrt(max(a * a - q * q, 0))
            pole = np.array([sx * .9, -.75, -.45]); pl = pole - e * pole.dot(e); pl /= np.linalg.norm(pl) + 1e-9; sk = sh[:3] + e * q + pl * h; tn = sh[:3] + e * Lc
            W = lambda x: (bdn @ np.array([*x, 1]))[:3]; z = bdn[:3, 2]
            M1, M2 = s._ruas(W(sh[:3]), W(sk), None, -bdn[:3, 0]), s._ruas(W(sk), W(tn), None, -bdn[:3, 0]); lk = k["atas"]
            if s.lengan == "buntung": T(loft(((-.05, .075, .075, 2., 0.), (.08, .075, .075, 2., 0.), (.19, .062, .062, 2., 0.)), 16, 2), M1, kul, 13 + i)
            else: T(loft(((-.075, .06, .06, 2.2, 0.), (-.03, .100, .10, 2.2, 0.), (.09, .105, .105, 2.2, 0.), (.185 if s.lengan == "panjang" else .15, .088, .088, 2.2, 0.)), 18, 2), M1, lk, 13 + i, **ps)
            if s.lengan == "panjang": T(loft(((-.03, .080, .08, 2.2, 0.), (.06, .086, .086, 2.2, 0.), (.135, .080, .08, 2.2, 0.)), 18, 2), M2, lk, 15 + i, **ps)
            T(loft(((-.03, .062, .062, 2., 0.), (.09, .064, .064, 2., 0.), (.17, .056, .056, 2., 0.)), 14, 2), M2, kul, 17 + i)
            if s.lengan != "buntung" or s.nama != "Lala":  # cap lingkaran bersilang di lengan
                cp = M1 @ G(0, .055, 0) @ RY(sx * (np.pi / 2) * .9) @ G(0, 0, .109); cg = gelap(lk if s.lengan != "buntung" else kul, .6)
                if s.lengan == "buntung": cp = cp @ G(0, 0, -.032)
                T(cincin(.021, .0025, 14, 4), cp, cg, 13 + i, flag=TANPA_BAYANG | TANPA_GARIS); T(kotak(.03, .004, .003), cp, cg, 13 + i, flag=TANPA_BAYANG | TANPA_GARIS); T(kotak(.004, .03, .003), cp, cg, 13 + i, flag=TANPA_BAYANG | TANPA_GARIS)
            if k.get("strip"): T(loft(((.05, .110, .110, 2.2, 0.), (.09, .112, .112, 2.2, 0.)), 18, 1, False), M1, k["strip"], 19)
            if k.get("jam") and i == 1: T(loft(((.10, .072, .072, 2., 0.), (.135, .070, .070, 2., 0.)), 16, 1, False), M2, k["jam"], 19); T(tabung(.048, .048, .025, 18), M2 @ G(0, .118, .068) @ RX(np.pi / 2), k["jam"], 19); T(tabung(.038, .038, .029, 18), M2 @ G(0, .118, .068) @ RX(np.pi / 2), "#F6F0DE", 20)
            # kepalan: dua bagian dengan satu belahan
            Mh = M2 @ G(0, .205, 0) @ RY(p["putar"][i] * sx)
            T(kotak(.150, .178, .175, .070, 4), Mh @ G(-sx * .016, .006, 0), kul, 21 + i); T(kotak(.110, .164, .170, .054, 4), Mh @ G(sx * .046, .002, .002), kul, 23 + i)
            out["tangan%d" % i] = Mh @ S(1 / u)
        # kepala
        lh = bdn @ G(0, .555 + up * .4, 0); lh[:3, :3] = lh[:3, :3] / np.linalg.norm(lh[:3, :3], axis=0) * u
        T(loft(((-.04, .10, .10, 2., 0.), (.06, .10, .10, 2., 0.)), 14, 1), lh, kul, 25)
        kep = lh @ RY(p["k_yaw"]) @ RX(p["k_pitch"]) @ RZ(p["k_roll"]) @ G(0, .035 + s.hh / 2, .01); out["kepala"] = kep
        if s.kerudung:
            hj, h2 = d["hijab"], d.get("hijab2"); cy = bdn @ G(0, .43, 0) @ RY(p["k_yaw"] * .35) @ RX(p["ayun"][2]) @ RZ(p["ayun"][3])
            T(loft(CAPE, 32, 3, False, .03, 5), cy @ S(1.02), hj, 26)
            T(loft(((-.30, .205, .20, 2.8, -.01), (-.12, .232, .215, 3., -.012), (.06, .236, .218, 3., -.012), (.20, .222, .205, 2.9, -.014), (.275, .165, .15, 2.6, -.016), (.295, .05, .05, 2.2, -.016)), 32, 3), kep, hj, 26)
            if h2: T(loft(tuple((.205 * np.cos(a) * 1. - .005, .168, .165, 2., .0) for a in (0,)) + ((.206, .170, .166, 2., 0.),), 8, 1), kep @ S(.01), h2, 27)
            if h2: T(cincin(1., .07, 36, 6), kep @ G(0, -.005, .196) @ S(.176, .202, .10), h2, 27)
            T(bola(.168, .195, .05, 30, 14), kep @ G(0, -.005, .182), kul, 28); s.zm = .182 + .046; s.ex, s.ey, s.my = .066, .028, -.088
        else:
            s.ex, s.ey, s.my = .074 * s.hw / .425, .0, -.108 * s.hh / .5
            T(kotak(s.hw, s.hh, s.hd, .115, 6, .93), kep, kul, 28); s.zm = s.hd / 2
            for sx in (-1, 1): T(kotak(.045, .10, .075, .022, 3), kep @ G(sx * (s.hw / 2 + .004), .0, -.02) @ RY(sx * .25), kul, 29); T(kotak(.02, .05, .035, .009, 2), kep @ G(sx * (s.hw / 2 + .024), .0, -.012) @ RY(sx * .25), gelap(kul, .8), 29)
            s._rambut(T, kep, p)
        s._wajah(T, kep, p, kul); return out

    def _ruas(s, a, b, z, xr=None):
        """Matriks ruas dari a ke b, sumbu +y sepanjang ruas."""
        y = b - a; L = np.linalg.norm(y); y = y / (L + 1e-9); x = np.cross(y, z) if xr is None else xr - y * xr.dot(y); x /= np.linalg.norm(x) + 1e-9; zz = np.cross(x, y)
        m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x * s.u, y * s.u, zz * s.u, a; return m

    def _garis(s, T, B, pts, c, tebal=.006, tutup=False, off=.004):
        P = tuple((float(x), float(y), float(s.zt(x, y) + off)) for x, y in pts); T(pita(P, tebal, tutup), B, c, 11, flag=TANPA_BAYANG | TANPA_GARIS | DEPAN)

    def _detail(s, T, B):
        k = s.k; g = gelap(k["atas"], .60); zt = s.zt
        def lem(x, y, dz=.006):  # bidang menempel pada permukaan depan badan
            z = zt(x, y); e = .01; nx, ny = -(zt(x + e, y) - z) / e, -(zt(x, y + e) - z) / e; return B @ G(x, y, z + dz) @ RY(np.arctan(nx)) @ RX(-np.arctan(ny))
        lin = lambda x0, x1, y0, y1, l=0, n=9: [(x, y0 + (y1 - y0) * t + l * 4 * t * (1 - t)) for t in np.linspace(0, 1, n) for x in (x0 + (x1 - x0) * t,)]
        if k.get("pola_a", 0) in (0,) and not k.get("rompi") and not k.get("celemek"):
            s._garis(T, B, [(-.105, .15), (-.06, .185), (.06, .185), (.105, .15), (.06, .112), (-.06, .112)], g, .0055, True)
            s._garis(T, B, [(-.075, .15), (-.045, .170), (.045, .170), (.075, .15), (.045, .128), (-.045, .128)], g, .004, True)
            for a in ((-.21, -.08, .085, .075, -.012), (.06, .215, .072, .092, -.012), (-.215, -.10, .245, .225, .012), (.12, .22, .22, .25, .01)): s._garis(T, B, lin(*a), g, .005)
        if k.get("kerah"):
            for sx in (-1, 1): T(poligon(((.004, .02), (.055, -.085), (.135, -.045), (.115, .045)) if sx > 0 else ((-.115, .045), (-.135, -.045), (-.055, -.085), (-.004, .02)), .026), B @ G(0, .512, .172) @ RY(sx * .42) @ RX(-.66), k["kerah"], 19)
        if k.get("nama"):
            T(bidang(), lem(-.105, .375) @ S(.095, .030, 1), "#1C1A1C", 19, pola=100, tx=s.txn, flag=TANPA_BAYANG)
            T(kotak(.078, .082, .004), lem(.105, .365, .001), gelap(k["atas"], .93), 19, flag=TANPA_BAYANG)
            T(poligon(((-.026, .026), (.0, .034), (.026, .026), (.024, -.012), (.0, -.034), (-.024, -.012))[::-1], .006), lem(.105, .365, .004), "#2A4C9A", 20, flag=TANPA_BAYANG)
            T(poligon(bintang(.017)[::-1], .004), lem(.105, .366, .010), "#F6C22E", 21, flag=TANPA_BAYANG | TANPA_GARIS)
        if k.get("tudung"):
            T(cincin(.135, .052, 28, 10), B @ G(0, .50, -.012) @ RX(np.pi / 2 - .16) @ S(1.15, 1.05, 1), k["tudung"], 19); T(kotak(.30, .17, .10, .05, 4), B @ G(0, .47, -.175) @ RX(.25), k["tudung"], 19)
        if k.get("panel"):
            T(pita(tuple((0., float(y), float(zt(0, y) + .016)) for y in np.linspace(.0, .452, 16)), .098, bulat=1), B, k["panel"], 20)
            for sx in (-1, 1): T(kotak(.022, .13, .02, .008, 2), lem(sx * .068, .335, .008), "#E7DCC4", 21 + (sx > 0))
        if k.get("rompi"):
            W = tuple((y, w * 1.045 + .004, dd * 1.05 + .006, e, z) for y, w, dd, e, z in TORSO[1:6]); T(loft(W, 32, 4, False), B, k["rompi"], 19)
            def sabuk(y0, y1, c, gr, f=1.075):
                H = halus(TORSO, 6); R = tuple((y, float(np.interp(y, H[:, 0], H[:, 1])) * f, float(np.interp(y, H[:, 0], H[:, 2])) * f, 2.4, .01) for y in (y0, y1)); T(loft(R, 32, 1, False), B, c, gr, flag=TANPA_GARIS)
            for y in (.075, .185): sabuk(y, y + .052, "#F07A28" if k["rompi"] != "#F2701D" else "#F7D23A", 20); sabuk(y + .012, y + .040, "#D9D7D2", 21, 1.085)
            for sx in (-1, 1):
                for w, c, o, gr in ((.050, "#F07A28" if k["rompi"] != "#F2701D" else "#F7D23A", .018, 20), (.028, "#D9D7D2", .022, 21)):
                    P = tuple((sx * .115, float(y), float(zt(sx * .115, y) * 1.05 + o)) for y in np.linspace(.24, .47, 7)); T(pita(P, w, bulat=1), B, c, gr, flag=TANPA_GARIS | TANPA_BAYANG)
            s._garis(T, B, [(0, y) for y in np.linspace(.05, .47, 9)], "#3A3A2A", .006, off=.026)
        if k.get("kancing"):
            s._garis(T, B, [(.0, y) for y in np.linspace(.03, .50, 11)], g, .005)
            for y in (.10, .19, .28, .37, .45): T(tabung(.0115, .0115, .010, 12), lem(.0, y, .002) @ RX(np.pi / 2), terang(k["atas"], .4), 20, flag=TANPA_BAYANG)
            if not k.get("pola_a"): s._garis(T, B, [(-.15, .33), (-.15, .40), (-.075, .405)], g, .005); s._garis(T, B, [(.09, .40), (.165, .395)], g, .005)
        if k.get("celemek"):
            c = k["celemek"]; H = tuple((y, w * 1.05, dd * 1.055 + .004, e, z) for y, w, dd, e, z in TORSO[1:5]); P = _cincin(halus(H, 4), 33)
            T(_depan(H), B, c, 19); 
            for x, y in ((-.12, .10), (.02, .07), (.14, .16), (-.06, .22), (.08, .30), (-.13, .32), (.0, .16)): T(poligon(bintang(.021, 5, .55)[::-1], .003), lem(x, y, .018), "#F6F1E4", 20, flag=TANPA_BAYANG | TANPA_GARIS)
            s._garis(T, B, [(x, .425 + .008 * np.sin(x * 160)) for x in np.linspace(-.13, .13, 40)], "#F6F1E4", .020, off=.02)
        if k.get("peluit"):
            s._garis(T, B, [(-.075, .47), (-.055, .40), (0., .30), (.055, .40), (.075, .47)], k["peluit"], .009, off=.012); T(kotak(.034, .026, .022, .009, 2), lem(0, .285, .016), "#D8D4CC", 21)
        if k.get("overall"):
            T(_depan(tuple((y, w * 1.04, dd * 1.05 + .003, e, z) for y, w, dd, e, z in TORSO[1:4]), .55), B, k["overall"], 19)
            for sx in (-1, 1): T(pita(tuple((sx * .13, float(y), float(zt(sx * .13, y) + .014)) for y in np.linspace(.26, .48, 7)), .036, bulat=1), B, k["overall"], 19)
        if k.get("bintang"): T(poligon(bintang(.072)[::-1], .010), lem(0, .345, .010), "#F2BE22", 21, flag=TANPA_BAYANG)
        if k.get("punggung"):
            z = zt(0, .3); T(bidang(), B @ RY(np.pi) @ G(0, .30, z + .006) @ S(.13, .19, 1), k["atas"], 11, pola=100, tx=teks(k["punggung"], k["atas"], "#24408E", 200, 290), flag=TANPA_BAYANG)

    def _rambut(s, T, K_, p):
        d, k = s.d, s.k; r, c = d["rambut"], d["cr"]; w, h, dd = s.hw, s.hh, s.hd; top = h / 2; gr = 30
        if r in ("raka", "dimas"):
            T(kotak(w + .065, .215, dd + .075, .042, 3), K_ @ G(0, top + .0, -.012), c, gr); T(kotak(w + .06, .32, .16, .04, 3), K_ @ G(0, top - .155, -dd / 2 + .02), c, gr)
            for sx in (-1, 1): T(kotak(.05, .20, .16, .018, 2), K_ @ G(sx * (w / 2 + .012), top - .125, -.075), c, gr)
            if r == "raka":
                for x, y, a, q in ((-.17, -.112, .14, .10), (-.095, -.130, -.20, .080), (-.02, -.108, .12, .09), (.065, -.134, -.14, .090), (.150, -.114, .20, .10)): T(kotak(q, .078, .05, .012, 1), K_ @ G(x * w / .425, top + y, dd / 2 + .006) @ RZ(a), c, gr)
                for x, z, y, a in ((-.09, .06, .080, .2), (.015, .02, .098, -.15), (.10, -.03, .082, .25), (-.03, -.10, .080, 0)): T(kotak(.110, .062, .10, .022, 2), K_ @ G(x, top + y + .018, z) @ RZ(a) @ RY(a), c, gr)
            if d.get("mencuat"):
                for x, z, a, l in ((-.19, .02, .55, .13), (-.12, .06, .28, .15), (-.03, .03, .05, .20), (.06, .05, -.12, .19), (.14, .03, -.35, .15), (.20, 0, -.6, .12), (.0, -.09, .1, .15)): T(kotak(.062, l, .06, .018, 2, 1.25), K_ @ G(x, top + .06 + l * .35, z) @ RZ(a), c, gr)
        elif r == "abah":
            T(kotak(w + .12, .215, dd + .12, .062, 4), K_ @ G(0, top + .010, -.012), c, gr); T(kotak(w + .06, .30, .15, .04, 3), K_ @ G(0, top - .15, -dd / 2 + .02), c, gr)
            for sx in (-1, 1): T(kotak(.05, .16, .13, .018, 2), K_ @ G(sx * (w / 2 + .012), top - .13, -.07), c, gr)
            if k.get("peci"):
                T(kotak(w + .02, .15, dd + .02, .035, 3, 1.05), K_ @ G(0, top + .135, -.012), "#2E241D", gr + 1)
                for sx in (-1, 1): T(cincin(.030, .008, 16, 6), K_ @ G(sx * .045, top - .105, dd / 2 + .02), c, gr + 2)
        elif r == "pakrt":
            for sx in (-1, 1): T(kotak(.085, .25, .30, .035, 3), K_ @ G(sx * (w / 2 + .012), top - .085, -.045), c, gr)
            T(kotak(w + .08, .28, .12, .035, 3), K_ @ G(0, top - .10, -dd / 2 + .0), c, gr)
            for i, z in enumerate((-.10, -.02, .06)): T(kotak(w + .09, .036, .072, .015, 2), K_ @ G(-.012, top + .012, z) @ RZ(.02 * (i - 1)), c, gr + 1 + i)
        elif r == "darto":
            T(kotak(w + .05, .095, dd + .05, .028, 3), K_ @ G(0, top + .015, -.005), c, gr); T(kotak(w + .03, .20, .10, .03, 2), K_ @ G(0, top - .12, -dd / 2 + .01), d["cr2"], gr + 1)
            for sx in (-1, 1): T(kotak(.035, .19, .15, .012, 2), K_ @ G(sx * (w / 2 + .008), top - .115, -.075), d["cr2"], gr + 1)
        elif r in ("ujang", "beni"):
            T(kotak(w + .04, .20, .13, .03, 2), K_ @ G(0, top - .13, -dd / 2 + .02), c, gr)
            for sx in (-1, 1): T(kotak(.035, .17, .13, .014, 2), K_ @ G(sx * (w / 2 + .010), top - .12, -.07), c, gr)
            if r == "ujang":
                T(kotak(w + .055, .225, dd + .055, .028, 3, .97), K_ @ G(0, top + .055, -.008) @ RX(-.04), "#2A221D", gr + 1); T(kotak(w + .075, .020, dd + .075, .009, 1), K_ @ G(0, top - .062, -.004) @ RX(-.04), "#A8742A", gr + 2)
            elif k.get("topi"):
                t = k["topi"]; T(loft(((.0, .245, .235, 3.2, 0.), (.10, .235, .225, 3.2, 0.), (.17, .215, .205, 3., 0.), (.185, .12, .12, 2.4, 0.)), 28, 3), K_ @ G(0, top - .055, -.005), t, gr + 1)
                T(loft(((-.055, .33, .32, 2.3, 0.), (.0, .25, .24, 3., 0.)), 28, 3, False), K_ @ G(0, top - .055, -.005), t, gr + 2); T(loft(((.0, .249, .239, 3.2, 0.), (.035, .247, .237, 3.2, 0.)), 28, 1, False), K_ @ G(0, top - .05, -.005), gelap(t, .8), gr + 3)
            else: T(kotak(w + .05, .15, dd + .05, .04, 3), K_ @ G(0, top, -.01), c, gr)
        elif r == "lala":
            T(kotak(w + .06, .20, dd + .07, .045, 3), K_ @ G(0, top - .03, -.010), c, gr); T(kotak(w + .05, .33, .14, .04, 3), K_ @ G(0, top - .16, -dd / 2 + .02), c, gr)
            for sx in (-1, 1):
                q = K_ @ G(sx * (w / 2 + .045), .02, -.06) @ RZ(p["ayun"][3] * 2.5 + sx * .1) @ RX(p["ayun"][2] * 2)
                T(kotak(.04, .035, .05, .012, 2), q, "#E03A2E", gr + 1); T(bola(.060, .080, .06, 16, 10), q @ G(sx * .025, -.075, 0), c, gr + 2); T(bola(.045, .055, .045, 14, 8), q @ G(sx * .03, -.185, 0), c, gr + 3)
        if k.get("peci") and r != "abah": T(kotak(w + .075, .17, dd + .085, .03, 3), K_ @ G(0, top + .035, -.01), "#2A221D", gr + 1); T(kotak(w + .09, .018, dd + .10, .008, 1), K_ @ G(0, top - .055, -.008), "#B98A34", gr + 2)

    def _wajah(s, T, K_, p, kul):
        d = s.d; f = TANPA_BAYANG | TANPA_GARIS; zm = s.zm; ex, ey = s.ex, s.ey; hd = s.kerudung
        def P(x, y, dz=.0):  # titik pada permukaan muka + arah normalnya
            if hd: q = max(1 - (x / .168) ** 2 - ((y + .005) / .195) ** 2, .05); z = .182 + .05 * q ** .5; n = np.array([x / .168 ** 2, y / .195 ** 2, (z - .182) / .05 ** 2])
            else:
                r = .115; ix, iy = s.hw / 2 * .96 - r, s.hh / 2 - r; qx, qy = max(abs(x) - ix, 0), max(abs(y) - iy, 0); q = max(r * r - qx * qx - qy * qy, .0004) ** .5; z = s.hd / 2 * .985 - r + q; n = np.array([np.sign(x) * qx, np.sign(y) * qy, q])
            n /= np.linalg.norm(n); return K_ @ G(x, y, z + dz) @ RY(np.arctan2(n[0], n[2])) @ RX(-np.arcsin(n[1]))
        lid = min(1, max(p["lid"], p["kedip"])); put = p["putih"]; dx, dy = p["mata"]; sk = .86 if hd else 1.
        for sx in (-1, 1):
            q = P(sx * ex, ey); bu = 1 - lid
            if bu > .16:
                if put > .5: T(bola(.037 * sk, .042 * sk, .008, 20, 8), q, "#FBF7EC", 40, flag=f); T(cincin(1., .10, 24, 5), q @ S(.037 * sk, .042 * sk, .02), "#2A1C16", 40, flag=f); T(bola(.014, .017, .012, 14, 8), q @ G(dx * .012, dy * .012, .003), "#1D1310", 41, flag=f)
                else:
                    T(bola(.0235 * sk, .037 * sk, .007, 20, 10), q @ G(dx * .013, dy * .010, 0), "#1D1310", 41, flag=f)
                    T(bola(.0085, .011, .009, 12, 6), q @ G(dx * .013 - .007, dy * .010 + .015 * sk, .0025), "#FFFFFF", 42, flag=f | POLOS); T(bola(.0045, .0055, .008, 10, 6), q @ G(dx * .013 + .007, dy * .010 - .015 * sk, .0025), "#EFE6DA", 42, flag=f | POLOS)
                if lid > .04:  # kelopak menutup dari atas
                    hh = .084 * sk * lid; T(kotak(.080 * sk, hh, .010, .003, 1), q @ G(dx * .004, .044 * sk - hh / 2, .008), kul, 43, flag=f | TANPA_GARIS)
                    T(pita(tuple((float(x), float(-.006 * (1 - (x / .031) ** 2) * (1 if lid > .3 else -1)), 0.) for x in np.linspace(-.031, .031, 7)), .008), q @ G(dx * .004, .044 * sk - hh, .0145), "#2A1C16", 44, flag=f)
            else:  # terpejam: melengkung senang atau datar
                l = .016 if p["senyum"] > .45 else -.010; T(pita(tuple((float(x), float(l * (1 - (x / .034) ** 2)), 0.) for x in np.linspace(-.034, .034, 9)), .0095), q @ G(0, -.004, .006), "#2A1C16", 44, flag=f)
            # alis: naik, miring (+ sedih, - marah)
            mi = p["alis_m"] + d.get("alis", 0); nk = p["alis_n"] * .026 + (.012 if put > .5 else 0); lb = .042 * sk
            T(pita(tuple((float(x), float(.010 * (1 - (x / lb) ** 2)), 0.) for x in np.linspace(-lb, lb, 9)), .0115 if not d.get("calis") else .013), P(sx * ex * 1.02, ey + .073 * sk + nk + (-lid * .012)) @ G(0, 0, .006) @ RZ(-sx * mi * .75), d.get("calis", "#231812"), 45, flag=f)
            # pipi
            T(bola(.034, .021, .004, 18, 6), P(sx * (ex + .034), ey - .068 * sk + .006 * max(p["senyum"], 0)), tuple(a * .72 + b * .28 for a, b in zip(warna(kul), (.93, .30, .20))), 46, flag=f)
        # mulut
        bk, lb, sm = p["buka"], p["lebar"], p["senyum"]; my = s.my; q = P(0, my); mm = .80 if hd else 1.
        if bk < .07:
            w = (.032 + .016 * max(sm, 0)) * mm * (.8 + .4 * lb); l = -.016 * sm
            if p["gelombang"] > .5: pt = tuple((float(x), float(.006 * np.sin(x / w * 7)), 0.) for x in np.linspace(-w, w, 21))
            else: pt = tuple((float(x), float(l * (1 - (x / w) ** 2)), 0.) for x in np.linspace(-w, w, 11))
            T(pita(tuple((round(a, 4), round(b, 4), 0.) for a, b, _ in pt), .0085), q @ G(0, 0, .006), "#2A1712", 47, flag=f)
        else:
            w = (.017 + .024 * lb + .010 * max(sm, 0)) * mm; h = (.007 + .038 * bk) * mm; c = q @ G(0, -h * .35, .001)
            T(bola(1., 1., .008, 22, 8), c @ S(w + .006, h + .006, 1), "#2A1210", 47, flag=f); T(bola(1., 1., .010, 22, 8), c @ S(w, h, 1), "#6B1B17", 48, flag=f)
            if p["gigi"] > .3 or sm > .5: T(kotak(1., 1., .010, .002, 1), c @ G(0, h * .55, .006) @ S(w * 1.35, h * .42, 1), "#FBF6EA", 49, flag=f)
            if bk > .22: T(bola(1., 1., .010, 16, 6), c @ G(0, -h * .52, .002) @ S(w * .62, h * .36, 1), "#EE8078", 49, flag=f)
        if d.get("kumis"):
            c = d["kumis"]; ky = my + .038 * (1 + .25 * bk)
            for sx in (-1, 1): T(pita(tuple((float(sx * x), float(.006 - 9 * (x - .012) ** 2 + (.004 if x < .01 else 0)), 0.) for x in np.linspace(0, .062, 10)), .024, bulat=.2), P(0, ky) @ G(0, 0, .010) @ RZ(sx * p["buka"] * .05), c, 50, flag=TANPA_BAYANG)
        if d.get("kacamata"):
            tb = d["kacamata"] == "bulat"; c = "#1F1917" if tb else "#6A4326"; R = .062 if tb else .043; th = .0075 if tb else .0035; z = zm + (.020 if not hd else .016)
            for sx in (-1, 1):
                T(cincin(R, th, 30, 8), K_ @ G(sx * ex * (1.0 if tb else 1.02), ey - .002, z) @ RY(sx * .06) @ S(1 if tb else 1.12, 1 if tb else .86, 1), c, 51)
                if tb:  # gagang: menyusur sisi kepala dari telinga, lalu menekuk ke bingkai
                    xs, zd = s.hw / 2 + .004, z - .012; pj = zd - .02; T(kotak(.013, .013, round(pj, 4), .005, 1), K_ @ G(sx * xs, ey + .002, .02 + pj / 2), c, 51)
                    lb = max(.012, xs - ex - R + .012); T(kotak(round(lb, 4), .013, .013, .005, 1), K_ @ G(sx * (xs - lb / 2 + .006), ey + .002, zd), c, 51)
                else: T(pita(tuple((float(sx * (ex + R + .01 + .03 * t)), float(ey - .02 - .10 * np.sin(t * 2.6) * .8), 0.) for t in np.linspace(0, 1, 10)), .006), K_ @ G(0, 0, z - .012), "#D9A93A", 52, flag=TANPA_BAYANG)
            T(kotak(.035, .009, .009, .003, 1), K_ @ G(0, ey + .006, z + .002), c, 51)
        if p["keringat"] > .3: T(loft(((-.018, .012, .008, 2., 0.), (.0, .013, .009, 2., 0.), (.030, .002, .002, 2., 0.)), 12, 3), P(s.hw * .33 if not hd else .115, .10 - .05 * ((p["keringat"] * 1.7) % 1)) @ G(0, 0, .008), "#9FD3EE", 53, flag=TANPA_BAYANG)


@lru_cache(None)
def _depan(R, lb=.62):
    """Lembar kain di sisi depan badan (celemek, overall)."""
    H = halus(R, 4); m = 17; a = np.linspace(-np.pi / 2 * lb * 1.3, np.pi / 2 * lb * 1.3, m); V = []
    for y, w, d, e, z in H: c, s = np.sin(a), np.cos(a); q = (np.abs(c) ** e + np.abs(s) ** e) ** (-1 / e); V.append(np.stack([w * c * q, np.full(m, y), d * s * q + z], 1))
    k = len(V); V = np.concatenate(V); i = (np.arange(k - 1)[:, None] * m + np.arange(m - 1)).ravel()
    return daftar(V, np.concatenate([np.stack([i, i + 1, i + m + 1], 1), np.stack([i, i + m + 1, i + m], 1)]))


from dasar import _cincin  # noqa: E402


def pose_diam():
    return dict(akar=I(), pinggul=PINGGUL, pinggul_y=0., pinggul_r=0., kaki=[G(-.115, 0, 0) @ RY(-.12), G(.115, 0, 0) @ RY(.12)], pipih=1., napas=1., b_yaw=0., b_pitch=0., b_roll=0., bahu=0.,
                tangan=[(-.33, .13, .10), (.33, .13, .10)], putar=[0., 0.], k_yaw=0., k_pitch=0., k_roll=0., ayun=[0., 0., 0., 0.], lid=0., kedip=0., putih=0., mata=(0., 0.), alis_n=0., alis_m=0.,
                senyum=0., buka=0., lebar=.5, gigi=0., gelombang=0., keringat=0.)
