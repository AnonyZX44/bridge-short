"""Properti yang dipegang atau diletakkan. Titik acuan: tempat tangan memegang (atau alas bila diletakkan)."""
from dasar import *
# jenis: (dua tangan?, tinggi pegangan dari alas)
JENIS = {"rantang": (0, .36), "buku": (0, .12), "rapor": (0, .12), "kertas": (0, .13), "surat": (0, .10), "amplop": (0, .06), "hp": (0, .07), "sapu": (0, .72), "ember": (0, .30), "kotak": (1, .11), "kado": (1, .11), "piring": (1, .02), "gelas": (0, .06), "centong": (0, .10),
         "tas": (0, .38), "tas_seblak": (0, .40), "payung": (0, .06), "piala": (1, .10), "bola": (1, .14), "toa": (0, .05), "bantal": (1, .14), "kunci": (0, .02), "uang": (0, .05), "bunga": (0, .10), "senter": (0, .05), "kardus": (1, .16), "bintang": (0, .06), "kipas": (1, .06), "mangkuk": (1, .05), "pulpen": (0, .05)}


def pasang(A, jenis, M, d):
    """M: alas benda di dunia. d: data benda (warna, teks)."""
    w = d.get("warna"); g = 700000 + d["_n"] * 20; T = lambda m, X, c, k=0, **kw: A.tambah(m, M @ X, c, grup=g + k, **kw); q = np.pi / 2
    if jenis == "rantang":
        for i in range(3): T(tabung(.115, .115, .088, 22), G(0, .005 + i * .096, 0), w or "#C3CCD2", i, kilap=.5); T(tabung(.121, .121, .014, 22), G(0, .086 + i * .096, 0), "#9BA6AD", 4)
        T(loft(((.0, .118, .118, 2., 0.), (.03, .09, .09, 2., 0.), (.045, .02, .02, 2., 0.)), 20, 2), G(0, .29, 0), w or "#C3CCD2", 5, kilap=.5)
        for a in (-.128, .128): T(kotak(.014, .33, .03), G(a, .18, 0), "#7F8A91", 6)
        T(cincin(.128, .011, 28, 6), G(0, .345, 0) @ S(1, .42, 1), "#7F8A91", 6)
    elif jenis in ("buku", "rapor"):
        c = w or ("#1F4A8C" if jenis == "rapor" else "#7A5AA6"); T(kotak(.20, .27, .035, .004, 1), G(0, .135, .02), c); T(kotak(.19, .255, .028), G(.008, .135, .02), "#F4F1E6", 1)
        t = d.get("teks", "RAPOR" if jenis == "rapor" else ""); 
        if t: T(bidang(.17, .10), G(0, .175, .0385), c, 2, pola=100, tx=teks(t, c, "#F0C94A", 340, 200), ps=(1, 1, 1)); A.M[-1] = (M @ G(0, .175, .0385) @ S(.17, .10, 1))[:3]; A.ob[-1] = bidang()
    elif jenis in ("kertas", "surat"):
        T(kotak(.20, .27, .006), G(0, .135, .0), "#F7F4E9"); t = d.get("teks")
        if t: A.tambah(bidang(), M @ G(0, .14, .0045) @ S(.185, .24, 1), "#F7F4E9", pola=100, tx=teks(t, w or "#F7F4E9", d.get("tinta", "#2A3E7A"), 370, 480), grup=g, flag=TANPA_BAYANG)
        else: [T(kotak(.14, .006, .002), G(0, .07 + i * .03, .004), "#6E7EA8", 1, flag=TANPA_BAYANG | TANPA_GARIS) for i in range(6)]
    elif jenis == "amplop": T(kotak(.24, .15, .018, .004, 1), G(0, .075, 0), w or "#E8CF9A"); T(poligon(((-.118, .148), (.118, .148), (.0, .06))[::-1], .003), G(0, 0, .010), "#D9BC80", 1)
    elif jenis == "uang": T(kotak(.19, .085, .004), G(0, .045, 0), w or "#A9B4B8"); A.tambah(bidang(), M @ G(0, .045, .003) @ S(.18, .078, 1), "#A9B4B8", pola=100, tx=teks(d.get("teks", "2000"), w or "#A9B4B8", "#3A4654", 360, 156), grup=g, flag=TANPA_BAYANG)
    elif jenis == "hp": T(kotak(.09, .17, .016, .007, 2), G(0, .085, 0), "#1E1B1E"); T(kotak(.078, .148, .004), G(0, .085, -.008), w or "#CFE4F7", 1, flag=POLOS | TANPA_BAYANG)
    elif jenis == "sapu":
        T(tabung(.014, .014, 1.12, 8), G(0, .28, 0), "#C98A3C"); T(loft(((.0, .12, .045, 2., 0.), (.24, .045, .032, 2., 0.), (.31, .024, .024, 2., 0.)), 14, 2), I(), "#6B4322", 1); T(tabung(.03, .028, .05, 10), G(0, .27, 0), "#C8321F", 2)
    elif jenis == "ember": T(tabung(.12, .16, .26, 20), I(), w or "#2F6FB8"); T(tabung(.145, .145, .012, 20), G(0, .235, 0), "#BFDDEA", 1); T(cincin(.155, .008, 26, 6), G(0, .27, 0) @ S(1, .5, 1), "#8A9298", 2)
    elif jenis in ("kotak", "kado", "kardus"):
        k = 1.35 if jenis == "kardus" else 1.; c = w or ("#F2A0B8" if jenis == "kado" else "#B98046"); T(kotak(.30, .20, .24, .006, 1), G(0, .10 * k, 0) @ S(k), c, 0, c2="#FFFFFF", pola=2 if jenis == "kado" else 0, skala=16)
        if jenis == "kado": T(kotak(.05, .206, .246), G(0, .10, 0), "#D8392E", 1); T(kotak(.306, .206, .05), G(0, .10, 0), "#D8392E", 1); [T(cincin(.045, .014, 14, 6), G(a, .235, 0) @ RZ(a * 9) @ S(1, .7, 1), "#D8392E", 2) for a in (-.045, .045)]
        else: T(kotak(.05, .204, .244), G(0, .10 * k, 0) @ S(k), "#D9C08A", 1)
        if d.get("teks"): A.tambah(bidang(), M @ G(0, .10 * k, .122 * k) @ S(.26 * k, .15 * k, 1), c, pola=100, tx=teks(d["teks"], c, "#231A14", 520, 300), grup=g, flag=TANPA_BAYANG)
    elif jenis in ("piring", "mangkuk"):
        if jenis == "piring": T(loft(((.0, .09, .09, 2., 0.), (.02, .17, .17, 2., 0.), (.028, .165, .165, 2., 0.)), 24, 1), I(), "#F2EDE0")
        else: T(loft(((.0, .06, .06, 2., 0.), (.05, .12, .12, 2., 0.), (.09, .14, .14, 2., 0.)), 24, 2), I(), "#EFE8DA")
        y = .045 if jenis == "piring" else .085; T(bola(.11, .055, .11, 18, 8), G(0, y, 0), w or ("#F6EFD8" if jenis == "piring" else "#D9622B"), 1); T(bola(.05, .03, .04, 10, 6), G(.05, y + .045, .02), "#D8922F", 2); T(bola(.03, .012, .03, 8, 5), G(-.04, y + .05, .03), "#4C9A3E", 3)
    elif jenis == "gelas": T(tabung(.038, .047, .13, 16), I(), w or "#D9E6E8", kilap=.6); T(tabung(.040, .043, .085, 16), G(0, .012, 0) @ S(1.02), "#B5623E", 1)
    elif jenis == "centong": T(tabung(.013, .013, .30, 8), I(), "#C98A3C"); T(bola(.055, .075, .025, 14, 8), G(0, .35, 0), "#D9A052", 1)
    elif jenis in ("tas", "tas_seblak"):
        c = w or ("#B5322A" if jenis == "tas_seblak" else "#6E4426"); T(kotak(.30, .26, .16, .02, 2), G(0, .14, 0), c); T(cincin(.09, .011, 20, 6), G(0, .29, 0) @ S(1, 1.2, 1), gelap_(c), 1)
        if jenis == "tas_seblak": T(tabung(.07, .07, .004, 20), G(0, .14, .081) @ RX(q), "#F4EBD2", 2, flag=TANPA_BAYANG)
    elif jenis == "payung":
        T(tabung(.011, .011, .95, 8), I(), "#3A3632"); R = tuple((.72 + .24 * float(np.cos(a)), .52 * float(np.sin(a)) + .001, .52 * float(np.sin(a)) + .001, 2., 0.) for a in np.linspace(1.45, 0, 8)); T(loft(R, 24, 1, False), I(), w or "#D8392E", 1); T(cincin(.03, .010, 14, 6), G(.03, -.01, 0), "#6E4426", 2)
    elif jenis == "piala": T(kotak(.13, .05, .13), G(0, .025, 0), "#6E4220"); T(loft(((.05, .03, .03, 2., 0.), (.12, .025, .025, 2., 0.), (.18, .09, .09, 2., 0.), (.30, .115, .115, 2., 0.)), 22, 3), I(), w or "#E0AE3A", 1, kilap=.8); [T(cincin(.045, .010, 16, 6), G(a, .24, 0), w or "#E0AE3A", 1) for a in (-.125, .125)]
    elif jenis == "bola": T(bola(.14, .14, .14, 22, 14), G(0, .14, 0), w or "#F2EDE0", c2="#2A2523", pola=2, skala=7)
    elif jenis == "bantal": T(kotak(.46, .28, .14, .065, 3), G(0, .14, 0), w or "#F4F1E8")
    elif jenis == "toa": T(tabung(.045, .15, .28, 20), G(0, .06, 0) @ RX(q), w or "#E9E4D8"); T(tabung(.13, .13, .008, 20), G(0, .06, .275) @ RX(q), "#8A8680", 1); T(kotak(.04, .12, .05, .01, 1), G(0, -.01, .06), "#C8321F", 2)
    elif jenis == "kunci": T(cincin(.03, .008, 14, 6), G(0, .05, 0), w or "#D9A93A"); T(kotak(.012, .09, .010), G(0, -.02, 0), w or "#D9A93A"); T(kotak(.03, .012, .010), G(.012, -.05, 0), w or "#D9A93A")
    elif jenis == "bunga": [T(tabung(.006, .006, .26, 6), RZ(a * .5), "#3E8B34") or T(bola(.045, .04, .045, 10, 6), RZ(a * .5) @ G(0, .28, 0), w or "#E0508A", 1) for a in (-.4, 0, .4)]
    elif jenis == "senter": T(tabung(.022, .022, .14, 12), G(0, .05, -.06) @ RX(q), "#2A2523"); T(tabung(.024, .042, .05, 14), G(0, .05, .08) @ RX(q), "#C8321F", 1); T(tabung(.036, .036, .004, 14), G(0, .05, .13) @ RX(q), "#FFF6D0", 2, flag=POLOS)
    elif jenis == "bintang": T(poligon(bintang(.09)[::-1], .02), G(0, .07, 0), w or "#F2BE22")
    elif jenis == "kipas": T(tabung(.10, .09, .03, 18), I(), "#E9E4D8"); T(tabung(.014, .014, .18, 8), G(0, .03, 0), "#B9B4AA", 1); T(cincin(.14, .008, 26, 6), G(0, .30, .02), "#B9B4AA", 1); [T(kotak(.055, .12, .008, .003, 1), G(0, .30, .02) @ RZ(i * 2.094 + d.get("_t", 0) * 14) @ G(0, .065, 0) @ RY(.4), w or "#4E8FC0", 2) for i in range(d.get("baling", 3))]
    elif jenis == "pulpen": T(tabung(.008, .008, .15, 8), I(), w or "#2F5FC8")


def gelap_(c): return tuple(x * .65 for x in warna(c))
