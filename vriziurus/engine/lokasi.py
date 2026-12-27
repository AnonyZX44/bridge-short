"""17 lokasi tetap. Tata letak dan warna mengikuti references/environment-bible.md.
Panggung: tokoh berdiri di sekitar x -1,5..1,5 dan z -0,6..1,2, kamera datang dari +z. Dinding satu sisi, jadi kamera boleh mundur menembusnya."""
from dasar import *
from functools import lru_cache

KREM, HIJAU, KAYU, KAYU2 = "#DCC79A", "#3F8552", "#A9713A", "#6E4220"


class Set:
    def __init__(s): s.A = Adegan(); s.goyang = []; s.uap = []
    def k(s, x, y, z, w, h, d, c, r=.0, ry=0., rz=0., rx=0., **kw):  # balok, pusat di x,y,z
        s.A.tambah(kotak(round(w, 4), round(h, 4), round(d, 4), r, 2 if r else 1), G(x, y, z) @ RY(ry) @ RZ(rz) @ RX(rx), c, **kw)
    def b(s, x, y, z, w, h, c, ry=0., rx=0., **kw):  # bidang satu sisi menghadap +z
        kw["flag"] = kw.get("flag", 0) | SATU_SISI; m = S(w, h, 1); s.A.tambah(bidang(), G(x, y, z) @ RY(ry) @ RX(rx) @ m, c, ps=(w, h, 1), **kw)
    def p(s, x, y, z, w, h, isi, ry=0., latar="#1F3A6E", tinta="#F5F0E0", **kw):  # papan bertulisan
        r = w / h; H = 220; s.A.tambah(bidang(), G(x, y, z) @ RY(ry) @ S(w, h, 1), latar, pola=100, tx=teks(isi, latar, tinta, int(H * r), H, **kw), flag=TANPA_BAYANG | (TANPA_GARIS if latar == "#F7F6EF" else 0))
    def t(s, x, y, z, r1, r2, h, c, **kw): s.A.tambah(tabung(r1, r2, h, kw.pop("m", 14)), G(x, y, z) @ RX(kw.pop("rx", 0)) @ RZ(kw.pop("rz", 0)), c, **kw)
    def bl(s, x, y, z, rx, ry, rz, c, **kw): s.A.tambah(bola(rx, ry, rz, kw.pop("m", 14), 9), G(x, y, z), c, **kw)
    def ruang(s, w, d, h, din, lantai, pl, sk, plafon="#CFC6B0", bawah=None, c2=None, tb=1.05):
        """Ruang tertutup; z belakang = -2.6."""
        zb = -2.6; zf = zb + d; zc = (zb + zf) / 2
        s.A.tambah(kotak(w, .04, d), G(0, -.022, zc), lantai, c2, pola=pl, skala=sk, flag=TANPA_BAYANG)
        for x, z, L, ry in ((0, zb, w, 0), (-w / 2, zc, d, np.pi / 2), (w / 2, zc, d, -np.pi / 2), (0, zf, w, np.pi)):
            if bawah:
                s.b(x, tb / 2, z, L, tb, bawah, ry, flag=TANPA_BAYANG); s.b(x, (h + tb) / 2, z, L, h - tb, din, ry, flag=TANPA_BAYANG); n = np.array([np.sin(ry), np.cos(ry)]) * .008
                s.b(x + n[0], tb, z + n[1], L, .035, "#EDE6D2", ry, flag=TANPA_BAYANG)
            else: s.b(x, h / 2, z, L, h, din, ry, flag=TANPA_BAYANG)
        s.A.tambah(bidang(), G(0, h, zc) @ RX(np.pi / 2) @ S(w, d, 1), tuple(x * 1.22 for x in warna(plafon)), flag=SATU_SISI | TANPA_BAYANG)
    def jendela(s, x, y, z, w, h, ry=0., kisi="teralis", luar="#A9D3EA", bk="#EFE8D8"):
        M = G(x, y, z) @ RY(ry); T = lambda a, b, c, ww, hh, dd, col, **kw: s.A.tambah(kotak(round(ww, 3), round(hh, 3), dd), M @ G(a, b, c), col, **kw); g = s.A.grup()
        s.A.tambah(bidang(), M @ G(0, 0, .012) @ S(w, h, 1), luar, flag=POLOS | TANPA_BAYANG); s.A.tambah(bidang(), M @ G(0, -h * .34, .016) @ S(w, h * .3, 1), "#6FA05A", flag=POLOS | TANPA_BAYANG | TANPA_GARIS)
        for a, b, ww, hh in ((0, h / 2, w + .1, .06), (0, -h / 2, w + .1, .06), (-w / 2, 0, .06, h), (w / 2, 0, .06, h), (0, 0, .045, h)): T(a, b, .03, ww, hh, .06, bk, grup=g)
        if kisi == "teralis":
            for a in np.linspace(-w / 2, w / 2, max(4, int(w / .16)))[1:-1]: T(a, 0, .025, .014, h, .014, "#3A3632", flag=TANPA_BAYANG)
            T(0, h * .15, .03, w, .014, .014, "#3A3632", flag=TANPA_BAYANG)
        elif kisi == "nako":
            for b in np.linspace(-h / 2, h / 2, int(h / .11) + 1)[:-1]: s.A.tambah(kotak(round(w - .05, 3), .075, .012), M @ G(0, b + .055, .035) @ RX(.5), "#DCE6E4", flag=TANPA_BAYANG)
    def gorden(s, x, y, z, w, h, c, c2, ry=0.):
        n = 5
        for i in range(n): s.A.tambah(kotak(round(w / n * 1.05, 3), h, .05, .02, 2), G(x, y, z) @ RY(ry) @ G((i - (n - 1) / 2) * w / n, 0, .012 * (-1) ** i), c, c2, pola=14, skala=6.5, grup=90001 + int(x * 10) % 50)
    def pintu(s, x, z, ry=0., c="#7A4A20", bk="#EDE6D6", w=.95, h=2.05):
        M = G(x, 0, z) @ RY(ry); s.A.tambah(kotak(w + .16, h + .08, .06), M @ G(0, h / 2 + .04, .0), bk); s.A.tambah(kotak(w, h, .07), M @ G(0, h / 2, .012), c)
        for y in (.55, 1.45): s.A.tambah(kotak(w * .72, .62, .02), M @ G(0, y, .05), terang_(c, .07), flag=TANPA_BAYANG)
        s.A.tambah(bola(.035, .035, .035), M @ G(w * .4, 1.0, .08), "#D9A93A")
    def meja(s, x, z, w=1.1, d=.55, h=.62, c="#B98046", kaki="#2C2624", ry=0.):
        M = G(x, 0, z) @ RY(ry); s.A.tambah(kotak(w, .05, d, .008, 1), M @ G(0, h, 0), c, pola=9, skala=2.5)
        for a in (-1, 1):
            for b in (-1, 1): s.A.tambah(kotak(.045, h, .045), M @ G(a * (w / 2 - .05), h / 2, b * (d / 2 - .05)), kaki)
        s.A.tambah(kotak(w * .92, .14, .02), M @ G(0, h - .10, -d / 2 + .06), c)
    def kursi(s, x, z, c="#C98A48", ry=0., kaki="#2C2624"):
        M = G(x, 0, z) @ RY(ry); T = lambda a, b, e, w, h, d, col: s.A.tambah(kotak(w, h, d), M @ G(a, b, e), col)
        T(0, .37, 0, .42, .04, .40, c); T(0, .68, -.19, .42, .16, .035, c); T(0, .52, -.19, .42, .07, .03, c)
        for a in (-.18, .18): T(a, .18, .17, .035, .36, .035, kaki); T(a, .38, -.19, .035, .76, .035, kaki)
    def jam(s, x, y, z, r=.17, bk="#1F1B1A"):
        M = G(x, y, z) @ RX(np.pi / 2); s.A.tambah(tabung(r, r, .05, 28), M, bk); s.A.tambah(tabung(r * .84, r * .84, .056, 28), M, "#F2EAD6")
        for i in range(12): s.A.tambah(kotak(.010, r * .13, .004), G(x, y, z + .06) @ RZ(i * np.pi / 6) @ G(0, r * .68, 0), "#2A2420", flag=TANPA_BAYANG | TANPA_GARIS)
        for a, l, w in ((-.9, .5, .016), (1.9, .68, .011)): s.A.tambah(kotak(w, r * l, .006), G(x, y, z + .064) @ RZ(a) @ G(0, r * l / 2, 0), "#2A2420", flag=TANPA_BAYANG | TANPA_GARIS)
    def kipas(s, x, y, z): s.t(x, y - .02, z, .012, .012, .35, "#E9E4D8"); s.goyang.append(("kipas", (x, y, z)))
    def neon(s, x, y, z, w=1.0, ry=0.): s.A.tambah(kotak(w + .06, .05, .13), G(x, y, z) @ RY(ry), "#E8E3D6", flag=TANPA_BAYANG); s.A.tambah(kotak(w, .035, .07), G(x, y - .035, z) @ RY(ry), "#FFFDF2", flag=TANPA_BAYANG | POLOS)
    def pohon(s, x, z, h=2.6, r=.85, c="#3E8B34"):
        g = s.A.grup(); s.t(x, 0, z, .10, .07, h * .62, "#7A4E2A")
        for a, b, e, q in ((0, 0, 0, 1), (-.55, -.12, .1, .7), (.55, -.05, .1, .75), (.1, .35, 0, .7)): s.A.tambah(bola(1, .88, 1, 12, 8), G(x + a * r, h * .78 + b * r, z + e * r) @ S(r * q), c, pola=19, skala=1.5, grup=g)
    def rumah(s, x, z, w, d, h, c, ry=0., atap="#B4502C", pintu=True):
        M = G(x, 0, z) @ RY(ry); s.A.tambah(kotak(w, h, d), M @ G(0, h / 2, 0), c, pola=20, skala=3.2); g = s.A.grup()
        for sg in (-1, 1): s.A.tambah(kotak(w + .5, .07, d * .62), M @ G(0, h + .26, sg * d * .27) @ RX(sg * .38), atap, pola=11, skala=6.5, grup=g)
        q = 1
        for a in np.arange(-w / 2 + .7, w / 2 - .4, 1.25):
            q += 1; s.A.tambah(kotak(.56, .66, .05), M @ G(a, h * .55, d / 2 + .01), "#EFE8D8"); s.A.tambah(kotak(.46, .56, .06), M @ G(a, h * .55, d / 2 + .012), "#53656B" if q % 2 else "#39424A")
        if pintu: s.A.tambah(kotak(.72, 1.55, .07), M @ G(w / 2 - .55, .78, d / 2 + .02), "#6E4220"); 
    def tiang(s, x, z, h=4.2):
        s.t(x, 0, z, .075, .055, h, "#8F8778"); s.k(x, h - .35, z, .95, .06, .06, "#8F8778"); s.k(x, h - .65, z, .6, .05, .05, "#8F8778"); s.k(x + .12, h - 1.0, z, .2, .3, .2, "#5E5A54", .02)
    def kabel(s, a, b, lentur=.35, tebal=.014):
        a, b = np.array(a, float), np.array(b, float); q = np.linspace(0, 1, 14); P = a + (b - a) * q[:, None]; P[:, 1] -= lentur * 4 * q * (1 - q)
        for u, v in zip(P, P[1:]):
            d = v - u; L = np.linalg.norm(d); m = np.eye(4); y = d / L; x = np.cross(y, [0, 0, 1.]); x /= np.linalg.norm(x) + 1e-9; m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, np.cross(x, y), u; s.A.tambah(tabung(tebal, tebal, 1., 5), m @ S(1, L, 1), "#2B2726", flag=TANPA_BAYANG | TANPA_GARIS)
    def sapu(s, x, z, rz=.12): M = G(x, 0, z) @ RZ(rz); s.A.tambah(tabung(.014, .014, 1.15, 8), M @ G(0, .30, 0), "#C98A3C"); s.A.tambah(loft(((.0, .10, .04, 2., 0.), (.26, .04, .03, 2., 0.), (.32, .025, .025, 2., 0.)), 12, 2), M, "#5A3A20")
    def skuter(s, x, z, c, ry=np.pi / 2):
        M = G(x, 0, z) @ RY(ry); T = lambda m, a, col, **kw: s.A.tambah(m, M @ a, col, **kw)
        for a in (-.42, .42): T(tabung(.17, .17, .09, 16), G(-.045, .17, a) @ RZ(-np.pi / 2), "#26211F"); T(tabung(.08, .08, .10, 12), G(-.05, .17, a) @ RZ(-np.pi / 2), "#D8D4CC")
        T(kotak(.26, .30, .55, .10, 3), G(0, .40, -.28), c, kilap=.5); T(kotak(.24, .07, .56, .03, 2), G(0, .60, -.24), "#2A2523"); T(kotak(.22, .05, .30, .02, 1), G(0, .20, .10), c); T(kotak(.28, .50, .09, .04, 2), G(0, .44, .32) @ RX(-.2), c, kilap=.5); T(kotak(.46, .04, .04, .015, 1), G(0, .80, .27), "#2A2523"); T(bola(.075, .075, .06), G(0, .73, .36), "#FFF6D8")
    def got(s, x, z, L): s.k(x, -.02, z, .42, .05, L, "#4B4650", flag=TANPA_BAYANG); s.k(x - .26, .03, z, .10, .12, L, "#B9A88C"); s.k(x + .26, .03, z, .10, .12, L, "#B9A88C")
    def pot(s, x, z): s.t(x, 0, z, .09, .13, .2, "#B5562F"); [s.bl(x + .07 * np.cos(i * 2.1), .32 + .05 * (i % 2), z + .07 * np.sin(i * 2.1), .10, .13, .10, "#4C9A3E", m=10) for i in range(4)]


def terang_(c, f): c = warna(c); return tuple(x + (1 - x) * f for x in c)

SEK = dict(din="#DCC89E", bawah=HIJAU, tb=1.0)


def RM1(s):
    s.ruang(6.4, 7, 2.9, "#DDCBA2", "#E2D3B4", 6, 1.25)
    s.b(.1, 1.18, -2.59, 3.6, .74, "#BFDDE2", c2="#F1EEE2", pola=7, skala=8, flag=TANPA_BAYANG); s.k(.1, .42, -2.32, 3.5, .84, .5, "#D8C7A0"); s.k(.1, .86, -2.3, 3.6, .05, .56, "#8E5E34")
    for a in (-1.2, -.35, .5, 1.35): s.k(a, .42, -2.06, .76, .68, .02, "#C6B186", flag=TANPA_BAYANG)
    s.k(-.9, .98, -2.35, .5, .16, .34, "#C9CED0", .02); s.t(.9, .89, -2.35, .16, .16, .15, "#9AA3A8"); s.t(.4, .89, -2.35, .11, .13, .11, "#3E7F9A")
    s.k(-.7, 1.75, -2.45, .9, .04, .24, KAYU2); s.bl(-.95, 1.87, -2.45, .11, .10, .08, "#D9642B"); s.t(-.6, 1.77, -2.45, .06, .06, .16, "#2F6FA8"); s.t(-.42, 1.77, -2.45, .05, .05, .13, "#E9C13A")
    s.A.tambah(tabung(.17, .17, .03, 20), G(.95, 1.62, -2.55) @ RX(np.pi / 2), "#4D4B4C"); s.k(.95, 1.38, -2.54, .035, .26, .03, "#4D4B4C"); s.k(1.35, 1.72, -2.5, .5, .03, .18, "#C9CED0")
    for i in range(4): s.A.tambah(tabung(.10, .10, .015, 16), G(1.17 + i * .11, 1.84, -2.5) @ RZ(np.pi / 2) @ RX(.2), "#EFEAE0")
    s.pintu(2.45, -2.55, c="#8BA3AF"); s.k(-2.3, .80, -2.2, .72, 1.6, .66, "#A9B4B8", .03); s.k(-1.96, 1.1, -1.85, .03, .4, .03, "#6C767A"); s.p(-2.35, 1.12, -1.86, .34, .42, "ATURAN\nLIBURAN", latar="#F4EBD2", tinta="#B02A1E")
    s.jendela(-3.17, 1.55, -.5, 1.7, 1.15, np.pi / 2); s.gorden(-3.08, 1.5, -1.6, .42, 1.4, "#C9A84A", "#6E5F22", np.pi / 2); s.gorden(-3.08, 1.5, .6, .42, 1.4, "#C9A84A", "#6E5F22", np.pi / 2)
    s.k(0, .66, -.95, 1.5, .05, .85, "#8E5E34"); s.k(0, .69, -.95, 1.54, .02, .89, "#CFE3C4", "#F3F1E2" and .0, ) ; s.A.mt[-1] = (*warna("#BFDDB8"), *warna("#F3F1E2"), 7, 9., 0, 0, s.A.g, 0, 1, 1, 1, 1)
    for a in (-.66, .66):
        for b in (-1.3, -.6): s.k(a, .33, b, .06, .66, .06, "#8E5E34")
    s.kursi(-1.12, -.95, KAYU, np.pi / 2, KAYU2); s.kursi(1.12, -.95, KAYU, -np.pi / 2, KAYU2); s.kursi(0, -1.62, KAYU, 0, KAYU2)
    s.t(-.4, .70, -1.0, .13, .13, .02, "#F2EDE0"); s.bl(-.4, .73, -1.0, .09, .03, .09, "#D8922F"); s.t(.32, .70, -.85, .045, .05, .11, "#C97F57"); s.t(.05, .70, -1.15, .06, .06, .15, "#E9E2D0"); s.t(.05, .85, -1.15, .065, .065, .04, "#C8321F")
    s.t(0, 1.95, -.95, .012, .012, .95, "#2B2726"); s.A.tambah(tabung(.27, .05, .20, 24), G(0, 1.80, -.95), "#2F6B4C"); s.bl(0, 1.80, -.95, .06, .06, .06, "#FFF3C4", flag=POLOS); s.neon(-1.5, 2.86, -.3, 1.1, .5); s.jam(-.1, 2.2, -2.59, .16, "#B02A1E")
def RM2(s):
    s.ruang(6.4, 7, 2.9, "#9DBE9C", "#E2D3B4", 6, 1.25)
    g = "#8C2F2A"; s.k(-.35, .30, -2.05, 2.5, .34, .85, g, .06, c2="#7A2622", pola=7, skala=16); s.k(-.35, .72, -2.38, 2.5, .62, .26, g, .08, c2="#7A2622", pola=7, skala=16)
    for a in (-1.68, .98): s.k(a, .45, -2.05, .24, .62, .88, g, .08)
    s.jendela(1.65, 1.65, -2.58, 1.3, 1.1); s.gorden(.85, 1.6, -2.5, .42, 1.55, "#8E5A2C", "#D9B06A"); s.gorden(2.45, 1.6, -2.5, .42, 1.55, "#8E5A2C", "#D9B06A")
    s.k(-1.95, 1.62, -2.48, .46, .42, .16, "#B5322A", .02); s.A.tambah(cincin(.12, .013), G(-1.95, 1.88, -2.48), "#7A1F1A"); s.bl(-1.95, 1.60, -2.395, .10, .10, .01, "#F4EBD2", flag=TANPA_BAYANG)
    s.jam(-.6, 2.15, -2.59); s.k(0, .20, -.55, 1.1, .05, .5, KAYU, .01, pola=9, skala=2.5); [s.k(a, .10, b, .05, .2, .05, KAYU2) for a in (-.48, .48) for b in (-.72, -.38)]
    s.k(0, .004, -.4, 2.6, .012, 1.7, "#A93A2C", flag=TANPA_BAYANG); s.pintu(-3.15, .4, np.pi / 2, c="#8BA3AF")
def RM3(s):
    s.ruang(5.4, 6.4, 2.8, "#B9B6B2", "#D9C9A8", 9, 1.6)
    s.k(-1.35, .26, -1.75, 1.35, .24, 1.7, "#7A4A24", .02); s.k(-1.35, .44, -1.72, 1.28, .18, 1.62, "#F1ECE0", .05); s.k(-1.35, .52, -1.35, 1.32, .10, .95, "#4F79A8", .04, c2="#2F4D78", pola=1, skala=4.5); s.k(-1.35, .60, -2.25, .8, .14, .36, "#F4F1E8", .06); s.k(-1.35, .62, -2.56, 1.4, .85, .07, "#6E4220", .02)
    s.jendela(1.25, 1.6, -2.58, 1.2, 1.1); s.gorden(.45, 1.5, -2.5, .40, 1.6, "#26365E", "#E4D3A4"); s.gorden(2.05, 1.5, -2.5, .40, 1.6, "#26365E", "#E4D3A4")
    s.p(-1.7, 1.85, -2.59, .75, .95, "MIMPI\nSETINGGI\nLANGIT", latar="#3A2A5E", tinta="#F0C94A"); s.p(-.55, 1.75, -2.59, .5, .62, "DESEMBER\nLIBUR", latar="#F4EBD2", tinta="#B02A1E")
    s.k(.6, .006, -.5, 1.7, .012, 1.2, "#C9A040", flag=TANPA_BAYANG); s.k(.6, .012, -.5, 1.56, .012, 1.06, "#A9322A", flag=TANPA_BAYANG); s.pintu(2.66, .2, -np.pi / 2, c="#8BA3AF")
    s.meja(1.75, -2.1, .95, .5, .66); s.k(1.6, .72, -2.15, .26, .08, .20, "#C8402F"); s.k(1.62, .79, -2.15, .24, .06, .19, "#2F6FA8")
def RM4(s):
    s.k(0, -.022, .6, 7, .04, 6.4, "#D2572F", c2="#EFE2BC", pola=8, skala=4.4, flag=TANPA_BAYANG); s.k(0, -.12, 4.4, 9, .04, 2.4, "#A89C88", pola=16, flag=TANPA_BAYANG)
    s.b(0, 1.5, -2.6, 7, 3.0, "#DDCBA2", flag=TANPA_BAYANG); s.pintu(1.75, -2.56); s.jendela(-1.5, 1.45, -2.58, 1.4, 1.1); s.k(0, 2.75, -1.9, 7.2, .10, 1.8, "#B4502C", rx=-.12, pola=11, skala=6)
    for a in (-3.0, 3.0): s.k(a, 1.35, .9, .2, 2.7, .2, "#F1ECE0")
    s.k(2.6, .32, -1.7, .5, .04, .5, "#2E8B47", .02); s.k(2.6, .62, -1.95, .5, .5, .05, "#2E8B47", .02); [s.k(2.6 + a, .16, -1.7 + b, .05, .32, .05, "#2E8B47") for a in (-.21, .21) for b in (-.21, .21)]
    s.t(-2.6, 0, -1.7, .05, .05, .5, "#E8E0CE"); s.t(-2.6, .5, -1.7, .36, .36, .035, "#EFE8D6", m=24); s.pot(-3.1, -2.2); s.pot(.75, -2.3)
    s.rumah(-6.5, -1, 4, 5, 2.4, "#EFB9A0", np.pi / 2); s.rumah(6.8, -1, 4, 5, 2.4, "#D9CBE0", -np.pi / 2)
def _kelas(s, papan, judul):
    s.ruang(7.2, 8, 3.0, SEK["din"], "#CFC4AE", 10, 3.6, bawah=HIJAU, tb=1.0)
    s.k(-.2, 1.62, -2.57, 3.3, 1.15, .05, "#B9BDC0", .01); s.b(-.2, 1.62, -2.54, 3.2, 1.05, "#F7F6EF", flag=TANPA_BAYANG); s.p(-1.05, 1.72, -2.53, 1.3, .7, papan, latar="#F7F6EF", tinta="#2A4C9A", sejajar="left", ukuran=42); s.k(-.2, 1.03, -2.5, 3.2, .04, .10, "#B9BDC0")
    s.jam(-.2, 2.55, -2.59); s.p(2.35, 1.95, -2.59, .9, .16, judul, latar="#1F5C38"); s.k(2.35, 1.5, -2.58, 1.1, .7, .03, "#9A6A36")
    for i, (a, b, c) in enumerate(((2.0, 1.62, "#F3D34A"), (2.32, 1.58, "#F4F1E6"), (2.66, 1.64, "#8FD0E6"), (2.1, 1.32, "#F2A0B4"), (2.45, 1.30, "#A8DC8C"), (2.72, 1.34, "#F4F1E6"))): s.k(a, b, -2.555, .22, .24, .01, c, rz=.06 * (-1) ** i, flag=TANPA_BAYANG)
    for z in (-1.2, .9): s.jendela(-3.58, 1.75, z, 1.5, .95, np.pi / 2, "nako"); 
    s.pintu(3.56, -.9, -np.pi / 2); s.meja(1.75, -1.85, 1.1, .6, .72, "#8E5E34", "#6E4220"); s.k(1.6, .78, -1.85, .3, .06, .22, "#24468A"); s.k(1.6, .84, -1.85, .28, .05, .21, "#24468A")
    for x, z, c in ((-2.55, -.6, "#7A5AA6"), (2.6, .45, "#C8402F"), (-2.55, .9, "#2F6FA8"), (2.6, 1.8, "#7A5AA6"), (-2.55, 2.3, "#C8402F")): s.meja(x, z); s.kursi(x, z + .5, c, np.pi)
    s.neon(-1.2, 2.97, -.8, 1.2); s.neon(1.3, 2.97, .8, 1.2); s.kipas(0, 2.7, .1)
def SK2(s): _kelas(s, "PEMBAHASAN\n1. Baca soal\n2. Tulis caranya", "MADING KELAS")
def SK3(s):
    _kelas(s, "BIOLOGI\nBab 4: Ekosistem", "MADING IPA 2"); r = np.random.default_rng(4)
    s.t(2.9, 0, -2.2, .16, .20, .42, "#2E8B47")
def SK1(s):
    s.k(0, -.022, -4, 5.0, .04, 18, "#E2D3B4", pola=6, skala=2.0, flag=TANPA_BAYANG); z0 = -4; L = 18; xl = -2.3
    s.b(xl, .5, z0, L, 1.0, HIJAU, np.pi / 2, flag=TANPA_BAYANG); s.b(xl, 1.95, z0, L, 1.9, SEK["din"], np.pi / 2, flag=TANPA_BAYANG); s.b(xl + .008, 1.0, z0, L, .035, "#EDE6D2", np.pi / 2, flag=TANPA_BAYANG)
    for z in (-1.6, -7.2): s.pintu(xl + .04, z, np.pi / 2); 
    for z, n in ((-.62, "XII IPS 3"), (-6.2, "XII IPA 2")): s.p(xl + .33, 2.35, z, .62, .2, n); s.k(xl + .33, 2.5, z, .02, .12, .02, "#3A3632")
    for z in (.7, -3.4, -5.0, -9): s.jendela(xl + .02, 1.75, z, 1.25, .9, np.pi / 2, "nako")
    s.k(xl + .12, 2.45, .05, .2, .04, .04, "#3A3632"); s.A.tambah(tabung(.06, .17, .24, 20), G(xl + .22, 2.45, .05) @ RX(np.pi / 2), "#A9ABA8"); s.A.tambah(tabung(.14, .14, .01, 20), G(xl + .22, 2.45, .285) @ RX(np.pi / 2), "#6E706E")
    s.A.tambah(bidang(), G(0, 2.95, z0) @ RX(np.pi / 2) @ S(5.2, L, 1), (1.1, 1.05, .93), flag=SATU_SISI | TANPA_BAYANG)
    for z in np.arange(-12.5, 4, 1.9): s.k(0, 2.86, z, 4.8, .16, .16, "#EADFC4", flag=TANPA_BAYANG); s.k(2.35, 1.45, z, .16, 2.9, .16, "#EADFC4")
    s.k(2.35, 1.0, z0, .07, .06, L, HIJAU); s.k(2.35, .55, z0, .05, .05, L, HIJAU); s.k(2.35, .16, z0, .14, .32, L, "#EADFC4"); s.k(2.4, 2.72, z0, .1, .22, L, "#1F5C38", flag=TANPA_BAYANG)
    for z in np.arange(-12, 4, .32): s.k(2.35, .72, z, .022, .5, .022, HIJAU, flag=TANPA_BAYANG)
    s.k(0, 1.45, -12.9, 5, 2.9, .1, SEK["din"]); s.k(.1, 1.6, -12.8, 1.3, .8, .04, "#9A6A36"); [s.k(-.3 + i * .27, 1.6 + .1 * (-1) ** i, -12.77, .2, .26, .01, c, flag=TANPA_BAYANG) for i, c in enumerate(("#F3D34A", "#F4F1E6", "#8FD0E6", "#F2A0B4"))]
    s.sapu(xl + .16, -.25, -.06); s.t(xl + .3, 0, .25, .12, .15, .24, "#2F6FB8")
    for x, z in ((5.5, -3), (6.5, -8), (5.2, .8), (7, -13)): s.pohon(x, z, 1.8, .95)
    s.k(9, -.8, -6, 9, .1, 26, "#8DB36A", flag=TANPA_BAYANG); s.k(10.5, .7, -7, 3, .1, 16, "#B4502C", rz=.35, pola=11, skala=5); s.k(10.6, .1, -7, 2.4, 1.6, 14, "#E9D9B4")
def SK4(s):
    s.ruang(4.6, 6, 2.8, "#DDCBA2", "#D9C9A8", 9, 1.6); c = "#5E3718"
    s.k(-.35, 1.0, -2.42, 2.1, 1.9, .06, "#4A2A12"); [s.k(-.35 + a, 1.0, -2.3, .06, 1.9, .34, c) for a in (-1.05, 0, 1.05)]; [s.k(-.35, y, -2.3, 2.1, .05, .34, c) for y in (.08, .7, 1.3, 1.95)]
    for i, q in enumerate(("#6A3A8C", "#6A3A8C", "#C8321F", "#C8321F", "#2F5FA8", "#E0A02C", "#2E8B47")): s.k(-1.25 + i * .11, .92, -2.25, .09, .38, .24, q)
    for a in (.15, .5): s.t(a, 1.33, -2.25, .06, .04, .05, KAYU2); s.A.tambah(loft(((.0, .02, .02, 2., 0.), (.08, .03, .03, 2., 0.), (.2, .085, .085, 2., 0.)), 14, 2), G(a, 1.38, -2.25), "#D9A93A", kilap=.5)
    s.p(-.9, 1.62, -2.26, .34, .44, "PIAGAM", latar="#F4EBD2", tinta="#6E4220"); s.jam(1.35, 2.15, -2.59, .22)
    s.k(0, .66, -.35, 2.3, .07, .75, "#7A4A20", .01, pola=9, skala=2.); s.k(0, .33, -.05, 2.2, .62, .05, "#6A3D18"); s.k(.55, .73, -.35, .20, .05, .16, "#26211F", .01); s.t(.55, .75, -.35, .010, .010, .26, "#26211F"); s.A.tambah(loft(((.0, .025, .025, 2., 0.), (.09, .032, .032, 2., 0.), (.12, .01, .01, 2., 0.)), 12, 2), G(.55, .98, -.33) @ RX(.4), "#26211F"); s.bl(.60, .76, -.29, .012, .012, .012, "#E03A2E", flag=POLOS)
    for i in range(5): s.k(-.72 + .01 * (i % 2), .705 + i * .018, -.4, .36, .016, .26, "#F4F1E6", ry=.05 * (-1) ** i)
    s.sapu(-1.95, -2.3); s.pintu(2.26, .6, -np.pi / 2)
def SK5(s):
    s.k(0, -.022, 2.2, 4.4, .04, 5.0, "#E2D3B4", pola=6, skala=2.0, flag=TANPA_BAYANG)
    for i in range(11): s.k(0, .085 + i * .17, -.55 - i * .30, 3.4, .17, .32, "#DECDA6"); s.k(0, .165 + i * .17, -.40 - i * .30, 3.4, .02, .03, "#8C2F2A", flag=TANPA_BAYANG)
    s.k(0, 1.92, -5.0, 3.6, .1, 2.6, "#E2D3B4"); s.b(0, 3.2, -6, 3.6, 2.6, "#CFE6F0", flag=TANPA_BAYANG | POLOS); s.k(0, 2.6, -5.9, 3.6, .08, .08, HIJAU)
    for a, r in ((-1.75, np.pi / 2), (1.75, -np.pi / 2)): s.b(a, 2.2, -1.2, 11, 4.4, "#DDCBA2", r, flag=TANPA_BAYANG); s.k(a * .95, 1.95, -2.05, .05, .06, 3.9, HIJAU, rx=.515)
def _langit_kampung(s, kabel=True):
    if kabel: s.tiang(1.9, -4.5); s.tiang(1.9, -11.5, 4.0); [s.kabel((1.9 + d, 3.8, -4.5), (1.9 + d, 3.6, -11.5)) for d in (-.4, 0, .4)]; [s.kabel((1.9 + d, 3.8, -4.5), (2.6 + d, 4.4, 4)) for d in (-.4, .4)]
def GG1(s, dekor=True):
    s.k(0, -.022, -8, 30, .04, 40, "#ADA08C", pola=16, skala=1., flag=TANPA_BAYANG); s.k(0, -.018, -8, 4.6, .04, 40, "#B9AD9A", pola=16, skala=1.3, flag=TANPA_BAYANG)
    for i, (z, a, b) in enumerate(((-2, "#EAD9A8", "#F0C4B0"), (-8.4, "#D9CBE0", "#EFE0B4"), (-14.8, "#F0C4B0", "#EAD9A8"))): s.rumah(-4.35, z, 6.0, 3.2, 2.3, a, np.pi / 2); s.rumah(4.55, z - 1, 6.0, 3.2, 2.3, b, -np.pi / 2)
    s.k(-2.4, .35, -4, .16, .7, 14, "#E6D9BC"); s.k(2.55, .35, -6, .16, .7, 14, "#E6D9BC"); s.pohon(-3.2, -9.5, 3.8, 1.3, "#357A30"); s.pohon(1.2, -22, 4, 1.6)
    s.t(-2.1, 0, -1.6, .03, .03, 2.0, "#8F8778"); s.p(-2.1, 1.85, -1.56, .66, .24, "RT 03"); s.pot(-2.15, -2.6); _langit_kampung(s)
    s.rumah(0, -26, 12, 3, 2.4, "#EFE0B4")
def GG2(s, terbuka=True):
    s.k(0, -.022, 0, 30, .04, 24, "#B4A894", pola=16, skala=1.1, flag=TANPA_BAYANG); z = -2.3
    s.b(0, 1.25, z - .5, 4.4, 2.5, "#E0B860", pola=12, skala=5.5, flag=TANPA_BAYANG)
    for a in (-2.1, 2.1): s.k(a, 1.2, z + 1.3, .12, 2.4, .12, KAYU2); s.k(a, 1.2, z - .4, .12, 2.4, .12, KAYU2)
    s.k(0, 2.5, z + .55, 5.0, .06, 2.7, "#A9A59C", rx=.10, c2="#B4703E", pola=11, skala=9); s.k(0, 2.38, z + 1.35, 4.5, .12, .12, KAYU2); s.t(0, 1.95, z + .5, .008, .008, .45, "#2B2726"); s.bl(0, 1.92, z + .5, .06, .08, .06, "#FFF0B8", flag=POLOS)
    s.k(-1.3, .32, z + .0, 1.5, .06, .5, "#4E8E4A", .01); [s.k(-1.3 + a, .16, z + b, .06, .32, .06, "#3B6E38") for a in (-.65, .65) for b in (-.18, .18)]; s.jam(1.5, 1.9, z - .49, .16)
    s.k(.75, .60, z + .75, 1.7, .06, .65, KAYU, .01, pola=9, skala=2.); [s.k(.75 + a, .3, z + .75 + b, .07, .6, .07, KAYU2) for a in (-.75, .75) for b in (-.24, .24)]
    s.t(.95, .63, z + .75, .22, .23, .30, "#B4BABC", m=22); s.t(.95, .925, z + .75, .205, .205, .02, "#F1ECDC", m=22); s.t(.35, .63, z + .8, .15, .20, .09, "#E8E4DA", m=18); [s.bl(.35 + .08 * np.cos(i * 1.9), .74, z + .8 + .08 * np.sin(i * 1.9), .07, .045, .05, "#D8922F", m=8) for i in range(6)]; s.uap.append((.95, .95, z + .75))
    s.p(-.2, 1.72, z - .485, .95, .42, "POS RONDA\nRT 03", latar="#C79A58", tinta="#2A2018"); s.got(0, z + 1.75, .01); s.k(0, .0, z + 1.75, 6, .03, .30, "#6E6670", flag=TANPA_BAYANG)
    s.rumah(-5.2, -2.6, 4.2, 3, 2.3, "#EAD9A8"); s.rumah(5.4, -2.6, 4.4, 3, 2.3, "#F0C4B0"); s.pohon(-2.9, -4.6, 3.8, 1.3, "#357A30"); s.pohon(3.0, -5, 3.4, 1.1); s.sapu(2.35, -1.05, -.10); s.sapu(2.55, -1.05, -.14)
def GG3(s):
    s.k(0, -.022, -8, 30, .04, 40, "#ADA494", pola=16, skala=1., flag=TANPA_BAYANG)
    for z, a, b in ((-2, "#EFE4C8", "#C6D8BE"), (-8.4, "#C6D8BE", "#EFE4C8")): s.rumah(-3.3, z, 6, 2.8, 2.2, a, np.pi / 2); s.rumah(3.3, z, 6, 2.8, 2.2, b, -np.pi / 2)
    s.rumah(0, -13.5, 7, 3, 2.2, "#F0E6B8"); s.k(1.35, .01, -5, .5, .06, 16, "#C4B8A4", flag=TANPA_BAYANG); s.k(-.5, .008, -1.4, .9, .012, .5, "#D8432F", c2="#F3E3B0", pola=21, skala=10, flag=TANPA_BAYANG)
    s.k(-1.55, .22, -1.2, .8, .05, .3, KAYU); [s.k(-1.55 + a, .11, -1.2, .05, .22, .24, KAYU2) for a in (-.35, .35)]; x, y, z = -1.55, 2.42, -2.0
    s.bl(x, y, z, .11, .09, .17, "#E08A32"); s.bl(x, y + .11, z + .15, .085, .075, .075, "#E08A32"); [s.A.tambah(tabung(.03, .002, .07, 6), G(x + a, y + .16, z + .15), "#E08A32") for a in (-.05, .05)]; s.pot(1.7, -1.8); _langit_kampung(s)
def GG4(s):
    s.k(0, -.022, -2, 40, .04, 5.4, "#CDBB98", pola=6, skala=.8, flag=TANPA_BAYANG); s.k(0, -.05, 3.2, 40, .05, 4.6, "#4B4744", pola=17, flag=TANPA_BAYANG); s.k(0, .0, .78, 40, .10, .16, "#6E9A62"); s.k(0, -.02, 3.4, 40, .01, .10, "#E9E2D0", flag=TANPA_BAYANG)
    for x, c in ((-7.6, "#EBC27A"), (-1.6, "#F0C98A"), (4.6, "#D9CBE0"), (10.6, "#EBC27A")): s.rumah(x, -4.4, 5.6, 3, 2.35, c)
    s.k(-4.7, .38, -2.35, 5, .76, .14, "#EFD9B4"); s.k(4.4, .38, -2.35, 5.5, .76, .14, "#EDB6A6"); s.pohon(2.9, -2.0, 2.9, .95); s.pohon(-6, -2.0, 2.7, .9); s.tiang(-2.9, -1.9); s.tiang(8, -1.9); s.kabel((-2.9, 3.85, -1.9), (8, 3.85, -1.9), .5); s.kabel((-2.9, 3.6, -1.9), (8, 3.6, -1.9), .5)
def _ruko(s, malam):
    for i, (x, n) in enumerate(((-3.6, "TOKO BESI"), (.2, "BENGKEL"), (4.0, "APOTEK"))):
        s.k(x, 2.4, -4.0, 3.8, 4.8, 2.6, "#D9C9A6"); s.k(x, 1.1, -2.68, 3.0, 2.2, .06, "#A7A39C", pola=13, skala=8); s.k(x, 2.42, -2.62, 3.4, .30, .06, "#F1EADA"); s.p(x, 2.42, -2.58, 1.3, .2, n, latar="#F1EADA", tinta="#A9322A"); s.k(x, 2.72, -2.2, 3.8, .12, 1.1, "#CDBD9A")
        for a in (-.9, .9): s.k(x + a, 3.6, -2.68, .8, .7, .05, "#6E6A78"); s.k(x + a, 3.6, -2.66, .6, .5, .05, "#F6C878" if malam and a > 0 else "#4E5568", flag=POLOS if malam and a > 0 else 0)
def NT1(s, malam=True):
    s.k(0, -.022, -1.0, 30, .04, 4.4, "#CDBD9E", pola=15, skala=2.4, flag=TANPA_BAYANG); s.k(0, -.06, 4.2, 30, .05, 6, "#57515E", pola=17, flag=TANPA_BAYANG); s.k(0, .0, 1.22, 30, .10, .14, "#E0D2B2"); _ruko(s, malam)
    s.k(.95, .66, -.85, 1.35, .06, .6, KAYU, .01, pola=9, skala=2.2); [s.k(.95 + a, .33, -.85 + b, .07, .66, .07, KAYU2) for a in (-.6, .6) for b in (-.22, .22)]; s.p(.95, .43, -.535, .8, .42, "PARKIR\nGRATIS", latar="#C08A4C", tinta="#231A14")
    s.t(1.35, .69, -.95, .075, .075, .24, "#3E6E96"); s.t(1.35, .93, -.95, .05, .04, .05, "#D8D4CC"); s.t(.62, .69, -.8, .035, .042, .10, "#B5623E"); s.k(1.0, .30, -1.45, .4, .04, .38, "#2F6FB8", .01); s.k(1.0, .55, -1.62, .4, .4, .04, "#2F6FB8", .01)
    s.t(-2.0, 0, -1.7, .03, .03, 2.2, "#8F8778"); s.p(-2.0, 2.05, -1.66, .66, .24, "RT 03"); s.pot(2.3, -2.2); s.pot(-2.7, -2.3); s.got(-1.6, -.2, 2.2)
    for i, c in enumerate(("#8A4FA8", "#E8E4DA", "#C8321F", "#2F6FC8", "#E8B52A")): s.skuter(-4.2 - i * .62, .55, c, .15)
    s.A.tambah(tabung(.17, .05, .12, 20), G(.4, 2.44, -1.9), "#4A4650"); s.bl(.4, 2.44, -1.9, .06, .06, .06, "#FFF1C0", flag=POLOS)
def NT2(s, malam=True):
    s.k(0, -.022, -8, 7, .04, 34, "#57515E" if malam else "#6E6A66", pola=17, flag=TANPA_BAYANG); [s.k(0, .002, z, .12, .01, 1.2, "#F1EBDC", flag=TANPA_BAYANG) for z in range(-14, 6, 3)]
    for a in (-5.4, 5.4): s.k(a, .03, -8, 4, .12, 34, "#CDBD9E", pola=15, skala=2.2)
    s.A.gabung(_putar(lambda q: _ruko(q, malam), G(9.0, 0, -6) @ RY(-np.pi / 2))); g = "#E8C98A" if malam else "#E6D6B0"; z = -17
    s.k(-1.5, 2.6, z, 6, 5.2, 4, g); s.A.tambah(poligon(((-3.2, 0.), (3.2, 0.), (0., 2.4)), .3), G(-1.5, 5.2, z + 1.85), g); s.k(-1.5, 8.0, z + 2, .10, .8, .10, "#F4EBD2"); s.k(-1.5, 8.15, z + 2, .45, .10, .10, "#F4EBD2")
    s.A.tambah(tabung(.85, .85, .1, 28), G(-1.5, 4.9, z + 2.0) @ RX(np.pi / 2), "#FFE9A8" if malam else "#9FC4D8", flag=POLOS); [s.k(-1.5, 4.9, z + 2.12, 1.7, .06, .04, "#8A6A3A", rz=i * np.pi / 4) for i in range(4)]
    s.k(-1.5, 1.25, z + 2.03, 1.5, 2.5, .1, "#FFD77A" if malam else "#7A4A20", flag=POLOS if malam else 0); s.k(3.0, 3.6, z + .4, 1.9, 7.2, 1.9, g); s.A.tambah(tabung(1.45, .02, 1.7, 4), G(3.0, 7.2, z + .4) @ RY(np.pi / 4), "#A93A2C")
    for a in (-3.4, .4, 3.0): s.k(a, 3.0 if a < 3 else 5.6, z + 2.03 if a < 3 else z + 1.37, .6, 1.3, .06, "#FFC65A" if malam else "#8FB6C8", flag=POLOS)
    s.p(-1.5, 3.0, z + 2.12, 3.2, .4, "SELAMAT NATAL", latar="#F4EBD2", tinta="#2E6B3C")
    for i, c in enumerate(("#C8321F", "#E8E4DA", "#2F6FC8", "#E8B52A", "#8A4FA8", "#E8E4DA", "#C8321F", "#2E8B47", "#2F6FC8")): s.skuter(3.0, -3.2 - i * .85, c, -np.pi / 2 + .2)
    [s.pohon(-5.8, z2, 3.2, 1.1, "#3A6B48" if malam else "#3E8B34") for z2 in (-5, -11)]
def WR1(s):
    s.k(0, -.022, 0, 20, .04, 14, "#CFC6B2", pola=6, skala=.7, flag=TANPA_BAYANG); s.b(0, 1.6, -3, 20, 3.2, "#E6DAC0", flag=TANPA_BAYANG); s.k(0, 3.0, -2.9, 20, .9, .3, "#2F6FA8", pola=13, skala=5); s.k(0, 2.52, -2.86, 20, .08, .3, "#7A1F2A")
    m = "#7A1F2A"; s.k(.35, .42, -1.35, 2.3, .84, .6, m); s.k(.35, .86, -1.35, 2.42, .06, .72, "#EFE3C8", .01); s.k(.35, .84, -1.0, 2.42, .03, .02, "#D9A93A"); s.p(.35, .45, -1.04, 1.9, .42, "SULTAN    SULTAN", latar=m, tinta="#E9B93A")
    s.A.tambah(poligon(((-.13, -.08), (.13, -.08), (.16, .09), (.07, .01), (0., .12), (-.07, .01), (-.16, .09)), .01), G(.35, .46, -1.035), "#E9B93A", flag=TANPA_BAYANG)
    [s.t(.35 + a, .86, -1.6, .02, .02, 1.5, "#B9B4AA") for a in (-1.12, 1.12)]; s.p(.35, 2.05, -1.55, 2.2, .62, "SEBLAK SULTAN\nRp35.000 PEDAS LEVEL RAJA", latar=m, tinta="#F0C94A", bingkai="#D9A93A"); s.k(.35, 2.05, -1.58, 2.26, .68, .03, "#D9A93A")
    s.t(-.45, .89, -1.35, .17, .2, .16, "#B4BABC", m=20); s.uap.append((-.45, 1.05, -1.35)); [s.t(1.15, .89 + i * .055, -1.35, .075, .085, .05, "#C8321F") for i in range(5)]; s.t(.8, .89, -1.3, .05, .05, .12, "#2E8B47")
    for a in (-2.4, 2.6): s.t(a, 0, -1.2, .14, .14, .36, "#C8321F", m=18); s.t(a, .36, -1.2, .16, .16, .04, "#A9261A", m=18)
def XX2(s):
    r = np.random.default_rng(2)
    for i in range(34):
        a = i / 34 * 2 * np.pi; s.bl(1.75 * np.cos(a), 1.05 + 1.75 * np.sin(a), -1.6 + .5 * r.random(), .38 + .2 * r.random(), .36, .3, "#F1EFEA", grup=77)


@lru_cache(None)
def _dibangun(kode, malam):
    s = Set(); f = globals()[{"NT3": "NT1"}.get(kode, kode)]
    f(s, malam) if kode in ("NT1", "NT2", "NT3") else f(s); return s


def _putar(f, M):
    q = Set(); f(q); q.A.M = [(M @ np.vstack([np.asarray(m), [0, 0, 0, 1]]))[:3] for m in q.A.M]; return q.A


DALAM = ("RM1", "RM2", "RM3", "SK2", "SK3", "SK4")
KODE = ["RM1", "RM2", "RM3", "RM4", "SK1", "SK2", "SK3", "SK4", "SK5", "GG1", "GG2", "GG3", "GG4", "NT1", "NT2", "NT3", "WR1", "XX2"]
MALAM_BAWAAN = ("NT1", "NT2")


def bangun(kode, waktu=None):
    """Kembalikan (Set, cahaya)."""
    if kode not in KODE: raise KeyError(kode)
    waktu = waktu or ("malam" if kode in MALAM_BAWAAN else "siang"); malam = waktu == "malam"; s = _dibangun(kode, malam)
    d = kode in DALAM; cah = dict(arah=(-.55, .72, .55) if kode not in ("SK1",) else (.62, .70, .40), terang=(1.07, 1.01, .90), bayang=(.70, .63, .62), kabut=(.93, .88, .78), jarak=60 if d else 48, langit=4 if d else 0, jari=6.5 if not d else 4.6, pusat=(0, .8, -.4))
    if waktu == "pagi": cah.update(arah=(-.72, .50, .48), terang=(1.13, 1.0, .82), bayang=(.68, .60, .62))
    if waktu == "sore": cah.update(arah=(.78, .42, .46), terang=(1.12, .95, .76), bayang=(.74, .63, .64), langit=4 if d else 2)
    if waktu == "senja": cah.update(arah=(.8, .35, .5), terang=(1.0, .70, .74), bayang=(.52, .38, .50), langit=4 if d else 2, kabut=(.8, .55, .6))
    if waktu == "subuh": cah.update(arah=(-.3, .8, .5), terang=(.62, .70, .92), bayang=(.36, .42, .62), langit=3, kabut=(.25, .33, .55), lampu=[(1.6, 2.6, .6, .5, .45, .35, 4.5)])
    if malam:
        if d: cah.update(terang=(.98, .86, .66), bayang=(.55, .45, .46), arah=(.1, .95, .35), kabut=(.6, .5, .45))
        else: cah.update(arah=(.25, .8, .55), terang=(.90, .78, .80), bayang=(.53, .44, .60), langit=1, kabut=(.38, .27, .46), jarak=34, lampu=[(.4, 2.4, -.8, .62, .44, .20, 4.6), (-2.2, 2.6, .4, .30, .20, .10, 4.)])
    if waktu == "kenangan": cah.update(terang=(1.10, 1.04, .90), bayang=(.80, .74, .68), kabut=(.95, .90, .76), jarak=22)
    if kode == "XX2": cah.update(langit=4, kabut=(.86, .90, .97), jarak=30, bayang=(.78, .76, .82))
    return s, cah
