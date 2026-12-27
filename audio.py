"""Musik satu tema + efek suara untuk Lake Hillier, danau merah muda -> music.wav, sfx.wav, ruang.wav. Semua disintesis, tanpa sampel unduhan.
Efek dibaca dari work/bunyi.json (dibuat check.mjs dari daftar BUNYI di web/story.js). Efek tanpa penyebab di gambar DITOLAK."""
import json, sys, wave, zlib, numpy as np
D = json.load(open("work/bunyi.json")); SR, DUR = 48000, D["total"] / 30; N = int(DUR * SR); rng = np.random.default_rng(7)
def filt(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    if hi: X = X / (1 + (f / hi) ** 4)
    if lo: X = X / (1 + (lo / f) ** 4)
    return np.fft.irfft(X, len(x))
def T(d): return np.arange(max(8, int(d * SR))) / SR
def noise(d): return rng.standard_normal(len(T(d)))
def put(buf, s, t, g=1.0):
    i = int(t * SR); i, s = (0, s[-i:]) if i < 0 else (i, s); j = min(len(buf), i + len(s))
    if j > i: buf[i:j] += s[:j - i] * g
def tepi(s, a=.02, b=.05): n = len(s); t = np.arange(n) / SR; return s * np.minimum(1, t / a) * np.clip((n / SR - t) / b, 0, 1)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def gema(x, d=.9, g=.25): # gema pendek supaya bunyi berada di dalam ruang
    k = noise(d) * np.exp(-T(d) * 5.5); k = filt(k, 180, 4200); k /= np.sqrt((k ** 2).sum()); n = len(x) + len(k); return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(k, n), n)[:len(x)] * g + x

# ================= MUSIK: satu tema 5 not (E C B A B) untuk piano dan gesek. Nasib danau hanya mengubah lapisan, tempo tetap.
music = np.zeros(N); BPM = 88; B8 = 60 / BPM / 2
def piano(m, d=1.2, br=1.0): t = T(d); f = mid(m); return (sum(np.sin(2 * np.pi * f * k * t * (1 + .00035 * k * k)) * np.exp(-t * (1.7 + 1.25 * k)) / k ** (1.55 - .5 * br) for k in range(1, 9)) + filt(noise(d), 800, 3000) * np.exp(-t * 90) * .10) * np.minimum(1, t / .003) * .8
def senar(m, d): t = T(d); ph = 2 * np.pi * np.cumsum(mid(m) * (1 + .0045 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .5))) / SR; return filt(sum(np.sin(k * ph + k) / k ** 1.35 for k in range(1, 8)), None, 2300) * np.minimum(1, t / .16) * np.clip((d - t) / .30, 0, 1) * .5
def alas(ms, d): t = T(d); s = sum(np.sin(2 * np.pi * mid(m) * k * t * (1 + .0012 * np.sin(m)) + m) / k ** 1.8 for m in ms for k in range(1, 5)); return filt(s, None, 1100) * np.minimum(1, t / .45) * np.clip((d - t) / .5, 0, 1) / len(ms)
def bas(m, d=.6): t = T(d); return (np.sin(2 * np.pi * mid(m) * t) + .35 * np.sin(4 * np.pi * mid(m) * t)) * np.exp(-t * 3.6) * np.minimum(1, t / .008)
def drum(): t = T(.6); return np.sin(2 * np.pi * np.cumsum(46 + 62 * np.exp(-t * 26)) / SR) * np.exp(-t * 7)
def tik(): t = T(.07); return filt(noise(.07), 3000, 9000) * np.exp(-t * 75)
# tema "danau": lima nada yang jatuh lalu naik lagi, sama di seluruh video; warnanya ikut nasib danau
Am, Fj, Dm, E7, C, G, Em, Csus = [45, 57, 60, 64, 69], [41, 53, 57, 60, 65], [38, 50, 57, 62, 65], [40, 52, 56, 59, 64], [36, 48, 55, 60, 64], [43, 50, 55, 59, 67], [40, 52, 55, 59, 64], [36, 48, 55, 62, 64]
JALUR = {"normal": [C, G, Am, Fj], "terancam": [Am, Fj, Dm, E7], "duka": [Am, Em, Fj, E7], "tipis": [Am, Csus, Fj, G], "harap": [Fj, G, Csus, C], "bangkit": [C, G, Fj, G], "puncak": [Am, Fj, Dm, E7]}
TEMA, TEMA_M = [76, 72, 71, 69, 71], [76, 72, 67, 69, 72]
for a, b, mood in D["nasib"]:
    if mood == "jeda": continue
    t0, t1 = a / 30, (b + 1) / 30; J = JALUR[mood]; tm = TEMA_M if mood in ("normal", "bangkit", "harap") else TEMA; i = 0; t = t0
    while t < t1 - .06:
        c = J[(i // 8) % 4]; q = i % 8; sisa = t1 - t
        if q == 0:
            put(music, tepi(alas(c[1:], min(B8 * 8.8, sisa + .4))), t, {"tipis": .20, "duka": .34, "harap": .32, "puncak": .36}.get(mood, .26)); put(music, bas(c[0], 1.0), t, .22 if mood in ("tipis", "duka") else .32)
        if mood == "normal": put(music, piano(c[[1, 3, 2, 4, 3, 2, 4, 3][q]] + 12, .9, .7), t, .13)
        if mood == "terancam":
            put(music, piano(c[1] + (12 if q % 2 else 0), .4, 1.2), t, .15); put(music, tik(), t, .07 + .05 * (q % 2 == 0))
            if q in (0, 3, 6): put(music, drum(), t, .40)
        if mood == "puncak":
            if q in (0, 2, 3, 4, 6): put(music, drum(), t, .42)
            put(music, senar(c[2] if q % 2 else c[1], .30), t, .17)
        if mood == "bangkit":
            put(music, piano(c[[1, 3, 4, 3, 2, 4, 3, 4][q]] + 12, .9, .9), t, .15)
            if q in (0, 4): put(music, drum(), t, .26)
            if q in (2, 6): put(music, tik(), t, .14)
        if mood == "tipis" and q in (0, 3, 6): put(music, piano(c[3] + 12, 1.4, .3), t, .11)
        if mood in ("duka", "harap") and q in (0, 4): put(music, piano(c[2 + (q == 4)], 1.6, .4), t, .15)
        if i % 16 == 0 and mood not in ("tipis", "puncak"):
            for k, x in enumerate(tm):
                tt = t + k * B8 * 2.6
                if tt < t1 - .2: put(music, (senar if mood in ("duka", "harap", "bangkit") else piano)(x + (12 if mood in ("bangkit", "normal") else 0), min(B8 * 3.2, t1 - tt + .2)), tt, {"duka": .20, "harap": .20, "bangkit": .17}.get(mood, .14))
        t += B8; i += 1
put(music, tepi(alas([48, 55, 60, 64, 67], 1.0), .02, .4), DUR - .75, .4); put(music, piano(72, .9), DUR - .75, .16)

# ================= EFEK SUARA: bahan menentukan frekuensi, momen besar = hentakan + bahan + gema
def denyut(f, d, k=10, tek=0): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + tek * np.exp(-t * 30))) / SR) * np.exp(-t * k)
def des(d, lo, hi, p=2): t = T(d); return filt(noise(d), lo, hi) * np.sin(np.pi * np.minimum(1, t / d)) ** p
def pecah(d, lo, hi, k): t = T(d); return filt(noise(d), lo, hi) * np.exp(-t * k)
def logam(fs, d, k): t = T(d); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * k * (1 + .35 * i)) for i, f in enumerate(fs)) / len(fs)
def angin(d, lo, hi, v=.35): t = T(d); return tepi(filt(noise(d), lo, hi) * (.65 + .35 * np.sin(2 * np.pi * v * t + 1)), .06, .12)
def gemuruh(d, hi=110): t = T(d); return tepi(filt(noise(d), 22, hi) * 3 * (.7 + .3 * np.sin(2 * np.pi * 3.1 * t)), .03, .3)
def tumpuk(*P):
    n = max(int(o * SR) + len(s) for s, o, _ in P); x = np.zeros(n)
    for s, o, g in P: i = int(o * SR); x[i:i + len(s)] += s * g
    return x
def ledakan(d=2.2): t = T(d); return np.tanh(tumpuk((denyut(38, d, 2.2, 2.2), 0, 1.5), (pecah(d, 30, 900, 2.8), 0, 1.6), (pecah(d, 900, 6500, 7), 0, .9), (pecah(d * .8, 200, 2500, 3), .12, .5)))
def suara(f0, f1, d, br=.25): t = T(d); f = f0 + (f1 - f0) * t / d; ph = np.cumsum(f * (1 + .02 * np.sin(2 * np.pi * 6 * t))) / SR; g = (np.mod(ph, 1) < .35) * 1.0 - .35; return tepi(filt(g + noise(d) * br, 350, 2600), .04, .10)
def retih(d, n, lo, hi, k=60, naik=0): # n butir kecil acak: kerikil, tepuk, percik
    x = np.zeros(len(T(d)) + SR); r = np.random.default_rng(n + int(lo))
    for q in np.sort(r.random(n)) ** (1 + naik): e = .04 + .05 * r.random(); put(x, pecah(e, lo * (.7 + .6 * r.random()), hi, k), q * d, .4 + .6 * r.random())
    return x[:len(T(d)) + SR // 5]
def ramai(d, n, lo, hi): # banyak suara berseru
    x = np.zeros(len(T(d))); r = np.random.default_rng(n)
    for i in range(n): f = lo + (hi - lo) * r.random(); q = .3 + .5 * r.random(); put(x, suara(f * .9, f * 1.18, q, .3), r.random() * max(.05, d - q) * .7, .5 + .5 * r.random())
    return tepi(x, .06, .25)
def tetesan(d, i): # satu tetes air ke genangan
    x = np.zeros(len(T(d))); t = T(.09); put(x, np.sin(2 * np.pi * np.cumsum(900 + 260 * (i % 3) + 900 * np.exp(-t * 60)) / SR) * np.exp(-t * 45), .08 + i * .27 + .09 * (i % 4), .5 + .5 * (i % 2)); return x
def gelembung(d, n, lo=260, hi=900): # gelembung naik: nada pendek yang meluncur ke atas
    x = np.zeros(len(T(d)) + SR); r = np.random.default_rng(n * 7 + 1)
    for q in np.sort(r.random(n)): e = .05 + .07 * r.random(); t = T(e); f = lo + (hi - lo) * r.random(); put(x, np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * t / e)) / SR) * np.sin(np.pi * t / e) ** .7, q * d, .3 + .7 * r.random())
    return x[:len(T(d))]
def tetesB(f=1150): t = T(.16); return np.sin(2 * np.pi * np.cumsum(f * (.55 + .75 * np.minimum(1, t / .05))) / SR) * np.exp(-t * 26)
def kaca(f, d=.7, k=7): return logam([f, f * 2.32, f * 4.25, f * 6.63], d, k)
def ombakS(d, per=3.4): t = T(d); return tepi(filt(noise(d), 180, 2400) * (.28 + .72 * np.sin(np.pi * ((t / per) % 1)) ** 3), .1, .2)
def kilauan(d, ms): return tumpuk(*[(tepi(kaca(mid(m), .9, 4), .004, .2), i * d / len(ms), .9 - .04 * i) for i, m in enumerate(ms)])
P = {
 "pantai": lambda d: angin(d, 140, 620, .22) * .45 + ombakS(d, 3.1) * .35, "ombak": lambda d: ombakS(d, 1.9) + angin(d, 120, 700, .3) * .4, "angin_puncak": lambda d: angin(d, 160, 900, .28) + angin(d, 700, 1700, .4) * .22, "kamar": lambda d: angin(d, 80, 240, .15) * .5 + .05 * np.sin(2 * np.pi * 100 * T(d)) + sum(tetesan(d, i) for i in range(max(2, int(d / .6)))) * .35, "bawah_air": lambda d: tepi(filt(noise(d), 40, 260) * 1.2 + gelembung(d, int(5 * d) + 2, 220, 620) * .35, .15, .25), "jam": lambda d: tepi(sum((np.mod(T(d), .366) < .012) * filt(noise(d), 1800, 5200) for _ in [0]) * 1.4 + angin(d, 140, 520, .25) * .25, .02, .1), "hujan": lambda d: tepi(filt(noise(d), 700, 7800) * .8 + retih(d, int(60 * d), 1200, 6500, 120)[:len(T(d))] * .5 + angin(d, 90, 500, .5) * .8, .10, .3), "terik": lambda d: tepi(filt(noise(d), 3800, 7200) * (.5 + .5 * np.sin(2 * np.pi * 21 * T(d))) * .30 + angin(d, 150, 480, .2) * .4, .1, .3),
 "tetes_jatuh": lambda d: tumpuk((tetesB(980), 0, 1), (tetesB(1420), .07, .35)), "tetes_gelas": lambda d: tumpuk((tetesB(1250), 0, 1.1), (kaca(2350, .4, 13), .005, .35), (tetesB(1750), .08, .4)), "tiup": lambda d: tepi(filt(noise(d), 300, 1500) * .5 + suara(150, 330, d, .1) * .5, .1, .08), "letus": lambda d: tumpuk((pecah(.05, 500, 7000, 80), 0, 1.3), (denyut(210, .14, 26, 1.2), 0, 1), (des(.16, 400, 2600, 1), .02, .5)), "desir": lambda d: des(max(d, .4), 160, 1500, 1.6) * 1.2, "whip": lambda d: des(.4, 260, 2600, 2.4) * 1.3, "jatuh": lambda d: tepi(filt(noise(d), 120, 1500) * np.linspace(.2, 1, len(T(d))) ** 1.5, .2, .25),
 "taruh_gelas": lambda d: tumpuk((kaca(1480, .5, 11), 0, .8), (denyut(180, .12, 32), 0, 1), (pecah(.04, 500, 3200, 80), 0, .7)), "denting": lambda d: tumpuk((kaca(2090, 1.0, 4.5), 0, 1), (kaca(2480, .9, 5), .004, .7)), "langkah_pasir": lambda d: tumpuk((des(.13, 350, 2600, 1), 0, 1), (denyut(95, .1, 32), 0, .6)), "angkat_air": lambda d: tumpuk((des(.3, 400, 2600, 1), 0, .7), *[(tetesB(1100 + 170 * (i % 3)), .1 + i * .11, .5) for i in range(5)]), "gosok": lambda d: tumpuk((des(.2, 900, 4200, .8), 0, 1), (des(.18, 700, 3400, .8), .19, .8)), "kubus_garam": lambda d: tumpuk((pecah(.05, 900, 5200, 70), 0, 1), (denyut(260, .09, 40), 0, .8), (retih(.12, 5, 2600, 8000, 120), .02, .4)), "gulung": lambda d: tepi((np.mod(T(max(d, .5)) * 26, 1) < .15) * filt(noise(max(d, .5)), 1400, 5200) * 1.5, .01, .05), "cebur": lambda d: tumpuk((tepi(filt(noise(.8), 260, 3600) * np.exp(-T(.8) * 5), .008, .2), 0, 1.2), (denyut(120, .25, 14, .6), 0, .9), (gelembung(.6, 9), .12, .5)),
 "masuk_air": lambda d: tumpuk((tepi(filt(noise(max(d, .8)), 90, 900) * np.linspace(1, .3, len(T(max(d, .8)))), .1, .25), 0, 1), (gelembung(.8, 14), .1, .7)), "pop_kecil": lambda d: tumpuk((tetesB(620), 0, 1), (tetesB(840), .09, .7)), "mendesis": lambda d: tepi(filt(noise(d), 2200, 9000) * np.exp(-T(d) * 1.6), .04, .3), "mekar": lambda d: tumpuk((kilauan(.35, [72, 76, 79, 84]), 0, .8), (des(.3, 300, 2400, 1), 0, .6)), "rona": lambda d: tumpuk((kilauan(max(d, .8), [60, 64, 67, 72, 76, 79, 84]), 0, .8), (des(max(d, .8), 200, 1800, 1.2), 0, .5)), "ciduk": lambda d: tumpuk((tepi(filt(noise(.7), 240, 2600) * np.exp(-T(.7) * 6), .01, .2), 0, 1), (gelembung(.7, 14, 240, 760), .08, .9)), "teropong": lambda d: tumpuk((logam([820, 1790, 2900], .2, 22), 0, .8), (logam([960, 2050], .2, 22), .09, .7), (pecah(.04, 500, 3000, 80), 0, .6)), "pena": lambda d: tepi(filt(noise(max(d, .3)), 1700, 6200) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 7 * T(max(d, .3))))), .005, .06),
 "guntur": lambda d: np.tanh(tumpuk((pecah(.5, 300, 5200, 9), 0, 1.4), (gemuruh(max(d, 1.5), 170) * np.exp(-T(max(d, 1.5)) * 1.4), .03, 1.6), (denyut(44, 1.2, 3, 1.4), 0, 1))), "guntur_jauh": lambda d: gemuruh(max(d, 1.4), 120) * np.sin(np.pi * np.minimum(1, T(max(d, 1.4)) / max(d, 1.4))), "luap": lambda d: tumpuk((tepi(filt(noise(max(d, .9)), 500, 4200) * .7, .05, .3), 0, 1), (gelembung(max(d, .9), 16, 420, 1100), 0, .6)), "dorong": lambda d: tumpuk((denyut(130, .22, 16, .7), 0, 1), (gelembung(.4, 8, 200, 520), .02, .8)), "surut": lambda d: tepi(np.sin(2 * np.pi * np.cumsum(520 * np.exp(-T(max(d, 1.2)) * 1.5) + 70) / SR) * .5 + filt(noise(max(d, 1.2)), 120, 1100) * np.linspace(1, .1, len(T(max(d, 1.2)))) * .8, .08, .3), "tepuk": lambda d: tumpuk((denyut(150, .12, 30), 0, .9), (pecah(.06, 350, 2600, 60), 0, .8)), "kristal": lambda d: tumpuk((retih(max(d, .9), 36, 2600, 9500, 120), 0, .8), (kilauan(.9, [84, 88, 91, 96]), .05, .6)), "tuang": lambda d: tumpuk((gelembung(max(d, .8), 20, 380, 1150), 0, 1), (tepi(filt(noise(max(d, .8)), 700, 4200) * .35, .04, .25), 0, 1)), "spanduk": lambda d: tumpuk((des(.35, 200, 2200, 1), 0, 1), (denyut(90, .2, 18), .26, .8), (pecah(.08, 300, 2600, 45), .26, .7)),
}
sfx, ruang = np.zeros(N), np.zeros(N); jumlah = {"kontak": 0, "gerak": 0, "ruang": 0}
for b in D["bunyi"]:
    if not b.get("sebab") or b.get("jenis") not in jumlah: sys.exit(f"DITOLAK: efek '{b['n']}' di frame {b['f']} tidak punya penyebab di gambar")
    if b["n"] not in P: sys.exit(f"DITOLAK: bunyi '{b['n']}' belum dibuat")
    rng = np.random.default_rng(zlib.crc32(f"{b['n']}{b['f']}".encode())); d = (b.get("dur") or 24) / 30; s = P[b["n"]](d); s = s / max(1e-9, np.abs(s).max()); jumlah[b["jenis"]] += 1
    if b["jenis"] == "ruang": put(ruang, s / max(1e-9, np.sqrt((s ** 2).mean())), b["f"] / 30, b["g"])
    else: put(sfx, s, b["f"] / 30, b["g"])   # sampel pertama tepat di frame sentuh
sfx = gema(sfx, .8, .16); music = gema(music, 1.4, .22)
def save(p, x, puncak=.9):
    x = x / max(1e-9, np.abs(x).max()) * puncak
    with wave.open(p, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
save("music.wav", music); save("sfx.wav", sfx); save("ruang.wav", ruang); print(f"music.wav, sfx.wav, ruang.wav siap: {DUR:.2f} detik, {jumlah}")
