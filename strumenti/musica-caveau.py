# Compone e registra la musica e gli effetti de Il Caveau (numpy, scipy, ffmpeg): python3 strumenti/musica-caveau.py
# Tutto è composto qui, nota per nota: nessun campione e nessun brano altrui.
# Ogni brano gira in tondo: le code rientrano all'inizio, e ai due capi c'è un po' di brano in più per un giro senza scalini.
import os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import lfilter, butter, sosfilt

SR = 32000
PAD = 0.25
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'caveau', 'suoni')
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def filtro(x, f, tipo='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), tipo, output='sos'), x)
def sfuma(x, a=0.004, r=0.02):
    n, m = int(a * SR), int(r * SR); x = x.copy()
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m)
    return x

# ---------- strumenti ----------
def corda(m, d, smorza=0.996, chiaro=0.5):
    # ritardo = periodo esatto: parte intera, parte frazionaria e mezzo campione scarso del filtro che smorza
    D = SR / hz(m) - chiaro; n = int(D); fr = D - n; N = int(d * SR)
    x = np.zeros(N); x[:n] = filtro(rng.uniform(-1, 1, n), 2500 if m < 50 else 6000)
    a = np.zeros(n + 3); a[0] = 1; a[n:n + 3] = -smorza * np.convolve([1 - chiaro, chiaro], [1 - fr, fr])
    y = lfilter([1], a, x); return sfuma(y / (np.abs(y).max() + 1e-9), 0.002, 0.05)
def basso(m, d): t = tt(d); return 0.75 * corda(m, d, 0.994, 0.6) + 0.5 * sfuma(np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 2.2), 0.005, 0.05)
def vibra(m, d): t = tt(d); f = hz(m); return sfuma((np.sin(2*np.pi*f*t) * np.exp(-t*1.8) + 0.28*np.sin(2*np.pi*4*f*t) * np.exp(-t*7) + 0.08*np.sin(2*np.pi*9.9*f*t)*np.exp(-t*25)) * (1 + 0.22*np.sin(2*np.pi*5.2*t)), 0.002, 0.06)
def ottoni(m, d, forza=1.0):
    t = tt(d); f = hz(m); y = 0
    inv = np.minimum(1, t / 0.035) * (0.65 + 0.35 * np.exp(-t * 5)); vib = 1 + 0.004 * np.sin(2*np.pi*5.5*t) * np.minimum(1, t / 0.4)
    fase = 2*np.pi*np.cumsum(f * vib) / SR
    for k in range(1, 12):
        if f * k > SR * 0.45: break
        y = y + np.sin(k * fase + k) / k ** 0.8 * inv ** (1 + k * 0.35 / forza)
    return sfuma(y * 0.5, 0.008, min(0.09, d / 3))
def archi(m, d, a=0.25):
    t = tt(d); y = 0
    for det in (-0.09, 0.0, 0.1):
        f = hz(m + det); y = y + 2 * ((t * f + rng.random()) % 1) - 1
    return sfuma(filtro(y, min(3200, hz(m) * 5)) * 0.33, a, min(0.35, d / 3))
def pizz(m, d=0.5): return corda(m, d, 0.97, 0.5)
def piano(m, d):
    t = tt(d); f = hz(m); y = sum(np.sin(2*np.pi*f*k*(1+0.0004*k*k)*t) * np.exp(-t*(1.1+0.6*k)) / k**1.3 for k in range(1, 9)); return sfuma(y * 0.6, 0.002, 0.08)
def cassa(): t = tt(0.3); return np.sin(2*np.pi*(48*t + 9*(1-np.exp(-t*28)))) * np.exp(-t*13)
def rumore(d, f, dec, tipo='band'): t = tt(d); return filtro(rng.uniform(-1, 1, len(t)), f, tipo) * np.exp(-t * dec)
def piatto(d=0.06): return rumore(d + 0.02, 7500, 1 / d * 2, 'high')
def ride(): t = tt(0.5); return rumore(0.5, 6000, 8, 'high') * 0.5 + 0.1 * sum(np.sin(2*np.pi*f*t) for f in (4123, 5311, 6437)) * np.exp(-t * 10)
def rullante(): t = tt(0.2); return rumore(0.2, [900, 7000], 22) + 0.5*np.sin(2*np.pi*190*t)*np.exp(-t*28)
def schiocco(): x = rumore(0.12, [1500, 4200], 55); y = np.concatenate([x, np.zeros(400)]); y[300:300+len(x)-300] += x[:-300] * 0.6; return y * 1.8
def bongo(f): t = tt(0.25); return np.sin(2*np.pi*(f*t + 1.2*(1-np.exp(-t*40)))) * np.exp(-t*18) + 0.15 * rumore(0.25, [800, 4000], 60)
def timpano(m, d=1.6): t = tt(d); f = hz(m); return sum(np.sin(2*np.pi*f*k*t) * np.exp(-t*v) * g for k, v, g in ((1, 2.5, 1), (1.5, 4, .5), (1.99, 5, .35), (2.44, 7, .2))) + 0.25 * rumore(d, [80, 600], 30)
def tic(f=2400): t = tt(0.05); return np.sin(2*np.pi*f*t) * np.exp(-t*130) + 0.4 * rumore(0.05, 4000, 160, 'high')

# ---------- banco di regia ----------
class Brano:
    def __init__(s, bpm, battute, swing=0.0):
        s.q = 60 / bpm; s.N = int(round(battute * 4 * s.q * SR)); s.asc = np.zeros((2, s.N)); s.riv = np.zeros((2, s.N)); s.swing = swing
    def metti(s, x, quarto, vol=1.0, pan=0.0, riv=0.2):
        b = np.floor(quarto); r = quarto - b
        if s.swing and abs(r - 0.5) < 0.01: quarto = b + 0.5 + s.swing
        i = (int(round(quarto * s.q * SR)) + np.arange(len(x))) % s.N
        for c, g in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
            np.add.at(s.asc[c], i, x * vol * g); np.add.at(s.riv[c], i, x * vol * g * riv)
    def chiudi(s, coda=1.6):
        out = np.zeros_like(s.asc); n = min(s.N, int(coda * 1.3 * SR))
        for c in range(2):
            ir = np.zeros(s.N); ir[:n] = filtro(rng.normal(size=n), 5000) * np.exp(-np.arange(n) / SR * 6.9 / coda); ir /= np.sqrt((ir ** 2).sum())
            out[c] = s.asc[c] + np.fft.irfft(np.fft.rfft(s.riv[c]) * np.fft.rfft(ir), s.N)
        return out

def salva(nome, x, giro=False, picco=0.82, kb=96):
    x = np.tanh(x / np.abs(x).max() * 1.5) ; x = x / np.abs(x).max() * picco
    if giro: p = int(PAD * SR); x = np.concatenate([x[:, -p:], x, x[:, :p]], axis=1)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: tmp = f.name
    with wave.open(tmp, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-map_metadata', '-1', '-b:a', f'{kb}k', os.path.join(QUI, nome + '.mp3')], check=True); os.unlink(tmp)
    print(f"{nome}: {x.shape[1] / SR - (2 * PAD if giro else 0):.4f} s")

# ---------- brani ----------
def attesa():
    # colpo grosso in giacca e cravatta: contrabbasso che cammina, schiocchi di dita, vibrafono e ottoni
    b = Brano(118, 16, swing=0.16)
    acc = [(38, [53, 57, 60, 64]), (38, [53, 57, 60, 62]), (43, [53, 58, 62, 65]), (45, [55, 61, 64, 70])] * 2 + [(46, [56, 62, 65, 69]), (45, [55, 61, 64, 67]), (43, [53, 58, 62, 65]), (45, [55, 61, 64, 70])] + [(38, [53, 57, 60, 64]), (41, [57, 60, 64, 67]), (43, [53, 58, 62, 65]), (45, [55, 61, 64, 70])]
    giri = [[0, 3, 5, 6], [7, 5, 3, 1], [0, 4, 7, 10], [0, 4, 7, 11]]
    for k, (r, v) in enumerate(acc):
        q = k * 4
        for j, n in enumerate(giri[k % 4]): b.metti(basso(r - 12 + n + 12 * (r < 40), b.q * 1.05), q + j, 0.95, 0, 0.06)
        if k % 2: b.metti(basso(r + 1, b.q * 0.4), q + 3.5, 0.5, 0, 0.05)
        for j in (1, 3): b.metti(schiocco(), q + j, 0.5, 0.25, 0.3)
        for j in range(4): b.metti(ride(), q + j, 0.16 if j % 2 else 0.11, -0.3, 0.1)
        for j in (1.5, 3.5): b.metti(ride(), q + j, 0.08, -0.3, 0.1)
        b.metti(rumore(0.25, [1500, 6000], 12), q, 0.05, -0.2)
        if k >= 4:
            for j, d in ((1.5, 0.25), (2, 0.9)) if k % 2 else ((3.5, 0.5),):
                for n in v: b.metti(ottoni(n, b.q * d, 0.55), q + j, 0.075, 0.35, 0.35)
    tema = [(0.5, 69, .5), (1, 72, .5), (1.5, 74, 1.5), (3.5, 72, .5), (4, 69, .5), (4.5, 65, 1), (6, 62, 2), (8.5, 62, .5), (9, 65, .5), (9.5, 67, 1.5), (11.5, 68, .5), (12, 69, 2.5)]
    tema2 = [(0, 77, 1.5), (1.5, 76, .5), (2, 74, 2), (4.5, 73, .5), (5, 76, .5), (5.5, 79, 1.5), (8, 77, 1), (9, 74, 1), (10.5, 70, 1), (12, 69, .5), (12.5, 73, .5), (13, 76, .5), (13.5, 79, 2)]
    for off, tm in ((0, tema), (16, tema), (32, tema2), (48, tema)):
        for q, n, d in tm:
            b.metti(vibra(n, b.q * (d + 1.6)), off + q, 0.3, 0.15, 0.45)
            if off == 48: b.metti(ottoni(n - 12, b.q * d, 0.4), off + q, 0.13, -0.3, 0.4)
    salva('attesa', b.chiudi(1.5), True)

def gioco():
    # si lavora in punta di piedi: pizzicati, bongo, orologio
    b = Brano(104, 16)
    giri = [(45, [57, 60, 64, 69]), (45, [57, 60, 64, 68]), (41, [57, 60, 65, 69]), (40, [56, 59, 64, 68])]
    fig = [0, None, 1, 2, None, 1, 3, None, 2, None, 1, 2, 0, None, 1, None]
    for k in range(16):
        r, v = giri[(k // 2) % 4] if k < 8 else giri[k % 4]; q = k * 4
        for j, n in enumerate(fig):
            if n is not None: b.metti(pizz(v[n], 0.45), q + j / 4, 0.42 if j % 4 == 0 else 0.3, -0.35 if j % 2 else 0.2, 0.35)
        for j, n in ((0, 0), (1.5, 0), (2, 7), (3.5, -2 if k % 4 == 3 else 0)): b.metti(basso(r - 12 + n, b.q * 0.8), q + j, 0.75, 0, 0.06)
        for j in range(8): b.metti(tic(2400 if j % 2 == 0 else 1900), q + j / 2, 0.1, 0.5, 0.15)
        for j, f in ((0.75, 320), (1, 240), (2.5, 320), (2.75, 320), (3, 240)): b.metti(bongo(f), q + j, 0.2, -0.45, 0.2)
        if k >= 8:
            for n in v[:3]: b.metti(archi(n, b.q * 4), q, 0.1, 0.1, 0.5)
        if k % 4 == 3: b.metti(vibra(v[3] + 12, 2.5), q + 2, 0.14, 0.4, 0.6); b.metti(vibra(v[2] + 12, 2.5), q + 2.5, 0.12, 0.3, 0.6)
        if k % 2 == 0: b.metti(cassa(), q, 0.5, 0, 0.05)
    salva('gioco', b.chiudi(1.4), True)

def duello():
    # due contro il tempo: basso ostinato, rullante, ottoni
    b = Brano(138, 16)
    rad = [40, 40, 43, 42] * 2 + [45, 45, 43, 42, 40, 43, 42, 47]
    for k, r in enumerate(rad):
        q = k * 4
        for j in range(8): b.metti(basso(r - 12 + (12 if j in (3, 6) else 0) + 12 * (r - 12 < 28), b.q * 0.5), q + j / 2, 0.7, 0, 0.05)
        for j in (0, 1.5, 2, 3.25): b.metti(cassa(), q + j, 0.7, 0, 0.05)
        for j in (1, 3): b.metti(rullante(), q + j, 0.35, 0.05, 0.25)
        for j in range(16): b.metti(piatto(0.035 if j % 4 else 0.09), q + j / 4, 0.1 if j % 2 else 0.16, 0.35, 0.05)
        for j, n in enumerate([12, 15, 19, 15, 18, 15, 19, 22]): b.metti(pizz(r + n + 12, 0.3), q + j / 2, 0.24, -0.4, 0.3)
        if k % 2:
            for n in (12, 15, 19, 22):
                b.metti(ottoni(r + n, b.q * 0.3), q + 2.5, 0.1, 0.3, 0.3); b.metti(ottoni(r + n + (1 if k % 4 == 3 else 0), b.q * 0.7), q + 3, 0.1, 0.3, 0.3)
        if k >= 8:
            for n in (12, 19): b.metti(archi(r + n + 12, b.q * 4, 0.05), q, 0.13, 0, 0.4)
    salva('duello', b.chiudi(1.1), True)

def miccia():
    # la miccia brucia: sale di mezzo tono ogni quattro battute
    b = Brano(150, 16)
    for k in range(16):
        r = 38 + k // 4; q = k * 4
        for j in range(16): b.metti(archi(r + (12 if j % 4 == 0 else 24 if j % 4 == 2 else 15 if k % 2 else 18), b.q * 0.24, 0.01), q + j / 4, 0.3 if j % 4 == 0 else 0.19, -0.2 + 0.4 * (j % 2), 0.2)
        for j in range(4): b.metti(cassa(), q + j, 0.75, 0, 0.05); b.metti(tic(3000), q + j, 0.22, 0.4); b.metti(tic(2200), q + j + 0.5, 0.18, 0.4)
        for j in (1, 3): b.metti(rullante(), q + j, 0.18 + 0.01 * k, 0, 0.2)
        if k % 4 == 3:
            for j in range(8): b.metti(rullante(), q + 2 + j / 4, 0.08 + 0.03 * j, 0, 0.2)
        b.metti(timpano(r - 12 + 12), q, 0.4, 0, 0.3)
        if k % 2 == 0:
            for n in (12, 18, 23): b.metti(ottoni(r + n, b.q * 1.2), q, 0.09, 0.3, 0.4)
    salva('miccia', b.chiudi(1.0), True)

def caveau():
    # davanti alla porta: battito, respiro di archi, un pianoforte lontano
    b = Brano(66, 12)
    acc = [(36, [48, 55, 60, 63]), (36, [48, 54, 60, 63]), (32, [48, 56, 60, 63]), (31, [47, 55, 59, 65])] * 3
    for k, (r, v) in enumerate(acc):
        q = k * 4
        for n in v: b.metti(archi(n, b.q * 4.3, 0.9), q, 0.2, (n % 5 - 2) / 4, 0.6)
        b.metti(archi(r, b.q * 4.2, 0.6), q, 0.45, 0, 0.3)
        for j in (0, 2): b.metti(cassa(), q + j, 0.9, 0, 0.15); b.metti(cassa(), q + j + 0.33, 0.55, 0, 0.15)
        for j in range(8): b.metti(tic(1700), q + j / 2, 0.06, 0.5, 0.3)
        mel = [[(1, 75), (1.5, 74), (2, 72)], [(1, 78), (2.5, 75)], [(1, 75), (1.5, 72), (3, 68)], [(1, 71), (2, 74), (3, 77)]][k % 4]
        if k >= 4:
            for j, n in mel: b.metti(piano(n, 3.5), q + j, 0.3, 0.25, 0.8)
        if k % 4 == 3: b.metti(timpano(31 + 12), q + 2, 0.35, 0, 0.5)
    salva('caveau', b.chiudi(3.0), True)

def vittoria():
    # il colpo è riuscito: orchestra da ballo in festa
    b = Brano(132, 16, swing=0.14)
    acc = [(41, [57, 60, 64, 67]), (38, [57, 60, 62, 66]), (43, [58, 62, 65, 69]), (36, [58, 60, 64, 67])] * 2 + [(46, [58, 62, 65, 67]), (47, [59, 62, 65, 68]), (41, [57, 60, 65, 69]), (38, [57, 60, 62, 66]), (43, [58, 62, 65, 69]), (36, [58, 60, 64, 67]), (41, [57, 60, 64, 67]), (36, [58, 60, 64, 67])]
    for k, (r, v) in enumerate(acc):
        q = k * 4
        for j, n in enumerate([0, 4, 7, 9 if k % 2 == 0 else 5]): b.metti(basso(r - 12 + n + 12 * (r < 40), b.q), q + j, 0.9, 0, 0.05)
        for j in range(4): b.metti(ride(), q + j, 0.2, -0.3); b.metti(cassa(), q + j, 0.3, 0, 0.05)
        for j in (1.5, 3.5): b.metti(ride(), q + j, 0.12, -0.3)
        for j in (1, 3): b.metti(rullante(), q + j, 0.3, 0, 0.2)
        for j, d in ((0, 0.35), (1.5, 0.9)) if k % 2 == 0 else ((0.5, 0.3), (1, 0.3), (2.5, 1.0)):
            for n in v: b.metti(ottoni(n, b.q * d), q + j, 0.1, 0.35, 0.3); b.metti(ottoni(n - 12, b.q * d), q + j, 0.07, -0.35, 0.3)
    mel = [(0, 72, .5), (.5, 74, .5), (1, 76, 1.5), (3, 72, .5), (3.5, 69, .5), (4, 74, 2.5), (7, 72, .5), (7.5, 70, .5), (8, 69, .5), (8.5, 70, .5), (9, 74, 1.5), (11, 77, 1), (12, 76, 1), (13, 74, .5), (13.5, 72, 2)]
    for off in (0, 16, 48):
        for q, n, d in mel: b.metti(ottoni(n, b.q * d, 1.3), off + q, 0.24, 0.05, 0.35)
    for q, n in ((32, 74), (33, 77), (34, 79), (36, 80), (37, 77), (38, 74), (40, 81), (42, 77), (44, 78), (46, 74)): b.metti(vibra(n, 1.5), q, 0.3, 0.1, 0.5); b.metti(ottoni(n - 12, b.q * .9), q, 0.16, 0.1, 0.4)
    salva('vittoria', b.chiudi(1.3), True)

# ---------- effetti ----------
def scena(d): b = Brano(60, d / 4); return b
def effetti():
    b = scena(8)   # la porta del caveau: catenacci, volano, tonnellate d'acciaio che si muovono, e la luce
    for k in range(6): b.metti(rumore(0.35, [300, 2500], 22) + 0.8 * timpano(36, 0.35)[:int(0.35 * SR)], 0.15 + k * 0.17, 0.5, -0.5 + k * 0.2, 0.5)
    t = tt(1.4); b.metti(sfuma(filtro(np.sign(np.sin(2*np.pi*np.cumsum(20 + 40*t)/SR)) * rng.uniform(0.3, 1, len(t)), [300, 1800], 'band'), 0.05, 0.3), 1.1, 0.35, 0.2, 0.4)
    t = tt(4); b.metti(sfuma(filtro(rng.normal(size=len(t)), 170) * (0.6 + 0.4 * np.sin(2*np.pi*3*t)), 0.5, 1.2), 2.2, 1.6, 0, 0.3)
    b.metti(sfuma(filtro(np.sin(2*np.pi*np.cumsum(190 + 30*np.sin(2*np.pi*0.7*t) + 25*rng.normal(size=len(t)))/SR), [150, 1400], 'band'), 0.6, 1), 2.3, 0.16, -0.3, 0.6)
    for k, n in enumerate([53, 60, 65, 69, 72, 77, 81]): b.metti(archi(n, 4.2, 1.5), 2.8 + k * 0.1, 0.14, (k - 3) / 4, 0.7); b.metti(vibra(n + 12, 2), 4 + k * 0.11, 0.1, (k - 3) / 4, 0.7)
    salva('porta', b.chiudi(2.4)[:, :int(7.6 * SR)])
    b = scena(4)   # fulmine
    for k in range(14): b.metti(rumore(0.09, [1500, 12000], 60), 0.02 + abs(rng.normal()) * 0.18, 1.1, rng.uniform(-.8, .8), 0.3)
    t = tt(0.9); b.metti(filtro(np.sign(np.sin(2*np.pi*100*t)) * rng.uniform(0, 1, len(t)) * (rng.random(len(t) // 400 + 1).repeat(400)[:len(t)] > 0.4), 900, 'high') * np.exp(-t * 4), 0.05, 0.6, 0, 0.2)
    t = tt(2.5); b.metti(filtro(rng.normal(size=len(t)), 220) * np.exp(-t * 2.2), 0.08, 2.6, 0, 0.4)
    salva('fulmine', b.chiudi(1.4)[:, :int(3 * SR)])
    b = scena(5)   # scoppio
    t = tt(3); b.metti(filtro(rng.normal(size=len(t)), 300) * np.exp(-t * 2), 0, 3, 0, 0.5); b.metti(rumore(0.6, [300, 6000], 9), 0, 1.6, 0, 0.5)
    b.metti(np.sin(2*np.pi*(30*t + 12*(1-np.exp(-t*8)))) * np.exp(-t*2.5), 0, 1.6, 0, 0.1)
    for k in range(12): b.metti(rumore(0.1, [1000, 7000], 50), 0.5 + rng.random() * 1.6, 0.25, rng.uniform(-1, 1), 0.5)
    salva('scoppio', b.chiudi(2)[:, :int(4 * SR)])
    b = scena(3)   # monete
    for k in range(34):
        f = rng.uniform(2800, 6200); t = tt(0.35); q = k * 0.035 + rng.random() * 0.06
        b.metti((np.sin(2*np.pi*f*t) + 0.6*np.sin(2*np.pi*f*1.47*t)) * np.exp(-t * 16), q, 0.22 * (1 - k / 50), rng.uniform(-.7, .7), 0.3)
    salva('monete', b.chiudi(0.8)[:, :int(2 * SR)])
    b = scena(3)   # serratura che si apre
    for q, v in ((0, 0.6), (0.11, 0.5), (0.34, 1.2)): b.metti(rumore(0.3, [400, 3500], 28) + 0.9 * timpano(38, 0.5)[:int(0.3 * SR)], q, v, 0, 0.5)
    for k, n in enumerate((69, 74, 78, 81)): b.metti(vibra(n, 1.6), 0.4 + k * 0.08, 0.35, (k - 1.5) / 3, 0.6)
    salva('serratura', b.chiudi(1.4)[:, :int(2.4 * SR)])
    b = scena(3)   # errore: metà del tesoro che se ne va
    for k, n in enumerate((55, 54, 48)):
        for m in (n, n + 6, n - 12): b.metti(ottoni(m, 0.3 if k < 2 else 1.1, 0.8), k * 0.26, 0.3, 0, 0.4)
    b.metti(timpano(36), 0.52, 1, 0, 0.5)
    salva('errore', b.chiudi(1.5)[:, :int(2.6 * SR)])
    b = scena(4)   # apertura di ogni gioco
    t = tt(0.7); b.metti(sfuma(filtro(rng.normal(size=len(t)), [800, 6000], 'band') * (t / 0.7) ** 2, 0.01, 0.02), 0, 0.5, 0, 0.3)
    for n in (38, 50, 57, 60, 64, 69, 74): b.metti(ottoni(n, 0.22, 1.4), 0.7, 0.24, (n - 55) / 30, 0.5); b.metti(ottoni(n + (1 if n in (60, 69) else 0), 1.1, 1.2), 1.0, 0.24, (n - 55) / 30, 0.5)
    b.metti(timpano(38), 0.7, 0.9, 0, 0.4); b.metti(timpano(38), 1.0, 1.1, 0, 0.5); b.metti(rumore(1.5, 5000, 3, 'high'), 1.0, 0.3, 0, 0.4)
    salva('sipario', b.chiudi(1.6)[:, :int(3.2 * SR)])

if __name__ == '__main__':
    os.makedirs(QUI, exist_ok=True)
    per_nome = dict(attesa=attesa, gioco=gioco, duello=duello, miccia=miccia, caveau=caveau, vittoria=vittoria, effetti=effetti)
    for n in sys.argv[1:] or per_nome: per_nome[n]()
