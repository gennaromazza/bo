# Musica di Effetto Domino: python3 strumenti/musica-domino.py [nomi]
# I brani di sottofondo sono composti qui; le canzoni da indovinare sono melodie di pubblico dominio, arrangiate per una piccola banda.
import importlib.util, os, sys
import numpy as np
qui = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mc', os.path.join(qui, 'musica-caveau.py')); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
M.QUI = os.path.join(qui, '..', 'domino', 'suoni'); os.makedirs(M.QUI, exist_ok=True)
SR, tt, hz, sfuma, filtro, rumore, Brano, salva, rng = M.SR, M.tt, M.hz, M.sfuma, M.filtro, M.rumore, M.Brano, M.salva, M.rng
basso, vibra, ottoni, archi, pizz, cassa, piatto, rullante, schiocco, bongo, tic, piano = M.basso, M.vibra, M.ottoni, M.archi, M.pizz, M.cassa, M.piatto, M.rullante, M.schiocco, M.bongo, M.tic, M.piano

# ---------- strumenti nuovi ----------
def marimba(m, d=0.6): t = tt(d); f = hz(m); return sfuma(np.sin(2*np.pi*f*t)*np.exp(-t*6) + 0.35*np.sin(2*np.pi*3.93*f*t)*np.exp(-t*22) + 0.1*np.sin(2*np.pi*9.5*f*t)*np.exp(-t*60), 0.001, 0.05)
def campanelli(m, d=1.0): t = tt(d); f = hz(m + 12); return sfuma(np.sin(2*np.pi*f*t)*np.exp(-t*4) + 0.3*np.sin(2*np.pi*2.76*f*t)*np.exp(-t*9), 0.001, 0.05)
def ukulele(m, d=0.5): return M.corda(m, d, 0.985, 0.45)
def fischio(m, d): t = tt(d); f = hz(m + 12); return sfuma(np.sin(2*np.pi*np.cumsum(f*(1 + 0.006*np.sin(2*np.pi*5.5*t)*np.minimum(1, t*5)))/SR) + 0.03*rumore(d, 3000, 0.1, 'high')[:len(t)], 0.03, 0.05) * 0.8
def organetto(m, d): t = tt(d); f = hz(m); return sfuma(sum(np.sign(np.sin(2*np.pi*f*k*t)) * g for k, g in ((1, .5), (2.003, .25), (0.998, .3))) * (1 + 0.12*np.sin(2*np.pi*6*t)) * 0.4, 0.015, 0.04)
def legno(f=900): t = tt(0.08); return np.sin(2*np.pi*f*t)*np.exp(-t*70)
def tessera(f=1): t = tt(0.09); return (np.sin(2*np.pi*950*f*t)*np.exp(-t*75) + 0.7*np.sin(2*np.pi*2300*f*t)*np.exp(-t*120) + 0.5*rumore(0.09, [1500, 7000], 110)) # due tessere che si toccano
def battimani(): x = rumore(0.16, [900, 3500], 35); y = np.zeros(int(0.2*SR)); [np.add.at(y, np.arange(len(x)) + int(k*SR), x*g) for k, g in ((0, .5), (.012, .6), (.024, 1))]; return y * 1.4

# ---------- sottofondi ----------
I, IV, V, vi, ii = (48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (45, [60, 64, 69]), (50, [62, 65, 69])
def ritmo_uku(b, q, v, vol=0.16):
    for j, g in ((0, 1), (1, .7), (1.5, .8), (2.5, .8), (3, .7), (3.5, .6)):
        for k, n in enumerate(v): b.metti(ukulele(n + 12, 0.35), q + j + k*0.015, vol*g, 0.35, 0.15)
def attesa():
    b = Brano(126, 16); acc = [I, vi, IV, V, I, vi, ii, V, IV, V, I, vi, ii, V, I, V]
    mel = [(0,76,.5),(.5,79,.5),(1,84,1),(2.5,83,.5),(3,81,.5),(3.5,79,.5),(4,76,1.5),(6,72,.5),(6.5,74,.5),(7,76,1),(8,77,.5),(8.5,76,.5),(9,77,.5),(9.5,81,1.5),(11.5,79,.5),(12,74,1),(13,79,.5),(13.5,78,.5),(14,79,2)]
    mel2 = [(0,81,1),(1,81,.5),(1.5,84,1),(3,81,1),(4,79,1),(5,79,.5),(5.5,83,1),(7,79,1),(8,76,.5),(8.5,79,.5),(9,84,1),(10,88,1.5),(12,86,.5),(12.5,84,.5),(13,81,1),(14,79,.5),(14.5,76,1)]
    for k, (r, v) in enumerate(acc):
        q = k*4; ritmo_uku(b, q, v)
        for j, n in ((0, 0), (1.5, 7), (2, 12), (3, 7)): b.metti(basso(r - 12 + n, b.q*.8), q + j, .7, 0, .05)
        for j in (0, 2): b.metti(cassa(), q + j, .5, 0, .05)
        for j in (1, 3): b.metti(battimani(), q + j, .3, -.2, .25)
        for j in range(8): b.metti(piatto(.03), q + j/2, .1 if j % 2 else .05, .4)
        b.metti(legno(1100), q + 2.75, .2, -.5, .2)
        if k >= 8:
            for j, n in enumerate(v + [v[1]]): b.metti(marimba(n + 12), q + j, .22, -.4, .3); b.metti(marimba(n + 12), q + j + .5, .15, -.4, .3)
    for off, m in ((0, mel), (16, mel), (32, mel2), (48, mel2)):
        for q, n, d in m:
            b.metti(fischio(n - 12 if off < 32 else n - 12, b.q*d*.95), off + q, .2, .1, .4)
            if off in (16, 48): b.metti(campanelli(n, 1), off + q, .13, .2, .4)
    salva('attesa', b.chiudi(1.1), True)
def gioco():
    b = Brano(108, 16); acc = [I, I, IV, V, vi, vi, ii, V] * 2
    for k, (r, v) in enumerate(acc):
        q = k*4; s = v + [v[0] + 12]
        for j, n in enumerate([0, 2, 1, 3, 2, 1, 3, 2]): b.metti(marimba(s[n] + (12 if k >= 8 and j % 4 == 0 else 0)), q + j/2, .34 if j % 2 == 0 else .22, -.3 + .1*j, .3)
        for j, n in ((0, 0), (2.5, 7), (3, 12)): b.metti(basso(r - 12 + n, b.q*.6), q + j, .65, 0, .05)
        for j in (.5, 1.25, 2, 3.25): b.metti(bongo(300 if j % 1 else 220), q + j, .17, .45, .2)
        for j in (1, 3): b.metti(schiocco(), q + j, .28, .2, .3)
        for j in range(4): b.metti(tessera(1 + .1*(j % 3)), q + j + .75, .1, -.5 + j*.3, .2)
        if k % 4 == 3:
            for j, n in enumerate((84, 83, 79, 76)): b.metti(campanelli(n, .8), q + 2 + j/2, .1, .3, .5)
        if k >= 8 and k % 2 == 0:
            for n in v: b.metti(pizz(n + 12, .4), q + 1.5, .16, .3, .3)
    salva('gioco', b.chiudi(1.2), True)
def intesa():
    b = Brano(132, 16); acc = [(45, [57, 60, 64, 67])]*2 + [(50, [57, 60, 62, 66])]*2 + [(45, [57, 60, 64, 67])]*2 + [(43, [55, 59, 62, 65]), (52, [56, 59, 62, 64])]; acc = acc*2
    for k, (r, v) in enumerate(acc):
        q = k*4
        for j, n in ((0, 0), (.75, 0), (1.5, 12), (2, 0), (2.75, 10), (3.25, 12), (3.5, 7)): b.metti(basso(r - 12 + n, b.q*.4), q + j, .85, 0, .03)
        for j in range(4): b.metti(cassa(), q + j, .65, 0, .04)
        for j in (1, 3): b.metti(battimani(), q + j, .42, 0, .2); b.metti(rullante(), q + j, .15, 0, .2)
        for j in range(16): b.metti(piatto(.025 if j % 4 != 2 else .08), q + j/4, .11 if j % 4 == 2 else .06, .35)
        for j in range(8): b.metti(tic(2600 if j % 2 == 0 else 2100), q + j/2, .1, -.5)
        for j in (.5, 1.75, 2.5):
            for n in v: b.metti(organetto(n, b.q*.18), q + j, .05, .3, .2)
        if k >= 8:
            for j, n in ((0, 0), (.5, 2), (1, 3), (2, 2), (3, 1)): b.metti(marimba(v[n] + 12), q + j, .24, -.35, .3)
        if k % 4 == 3:
            for n in v: b.metti(ottoni(n, b.q*.25), q + 3, .09, .2, .3); b.metti(ottoni(n + 1, b.q*.25), q + 3.5, .09, .2, .3)
    salva('intesa', b.chiudi(.9), True)
def finale():
    b = Brano(92, 12); acc = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]*3
    for k, (r, v) in enumerate(acc):
        q = k*4
        for j in range(8): b.metti(tessera(.9 + .05*(j % 4)), q + j/2, .2, -.7 + j*.2, .3)
        for n in v: b.metti(archi(n, b.q*4.1, .4), q, .16, (n % 5 - 2)/4, .5)
        b.metti(archi(r - 12, b.q*4, .3), q, .4, 0, .2); b.metti(cassa(), q, .8, 0, .15); b.metti(cassa(), q + 2.5, .5, 0, .15)
        for j, n in enumerate([0, 1, 2, 1]): b.metti(marimba(v[n] + 12, 1), q + j, .22, .3, .5)
        if k >= 4: b.metti(campanelli(v[2] + 12, 1.6), q + 1.5, .14, .4, .7); b.metti(campanelli(v[1] + 12, 1.6), q + 3, .12, .3, .7)
        if k % 4 == 3:
            for j in range(8): b.metti(rullante(), q + 2 + j/4, .03 + .02*j, 0, .3)
    salva('finale', b.chiudi(2.0), True)
def vittoria():
    b = Brano(152, 16); acc = [I, I, IV, V, I, vi, ii, V, IV, IV, I, I, ii, V, I, V]
    mel = [(0,79,.5),(.5,79,.5),(1,84,1),(2,79,.5),(2.5,84,.5),(3,88,1),(4,86,.5),(4.5,84,.5),(5,79,1.5),(8,81,.5),(8.5,81,.5),(9,86,1),(10,81,.5),(10.5,86,.5),(11,89,1),(12,88,.5),(12.5,86,.5),(13,83,1),(14,79,1)]
    for k, (r, v) in enumerate(acc):
        q = k*4
        for j, n in enumerate((0, 4, 7, 4)): b.metti(basso(r - 12 + n, b.q*.9), q + j, .85, 0, .04)
        for j in range(4):
            b.metti(cassa(), q + j, .45, 0, .04)
            for n in v: b.metti(organetto(n + 12, b.q*.2), q + j + .5, .06, .35, .15); b.metti(ottoni(n, b.q*.2), q + j + .5, .06, -.3, .2)
        for j in (1, 3): b.metti(rullante(), q + j, .35, 0, .2); b.metti(battimani(), q + j, .3, 0, .2)
        for j in range(8): b.metti(piatto(.04), q + j/2, .14 if j % 2 else .08, .4)
    for off in (0, 16, 32, 48):
        for q, n, d in mel: b.metti(ottoni(n - 12, b.q*d, 1.2), off + q, .26, .05, .3); b.metti(campanelli(n, .8), off + q, .1, .3, .4)
    salva('vittoria', b.chiudi(1.1), True)

# ---------- la banda: melodie di pubblico dominio ----------
# nota:durata in quarti; r = pausa. Gli accordi: uno per battuta.
S = {
 'martino': (112, 4, 'C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 C4:1 G3:1 C4:2 C4:1 G3:1 C4:2', 'C C C C C C C C'),
 'jingle': (150, 4, 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2', 'C C C C F C G G'),
 'gioia': (120, 4, 'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2', 'C G C G C G C C'),
 'elisa': (92, 1.5, 'r:1 E5:.25 D#5:.25 E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 A4:.75 C4:.25 E4:.25 A4:.25 B4:.75 E4:.25 G#4:.25 B4:.25 C5:.75 E4:.25 E5:.25 D#5:.25 E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 A4:.75 C4:.25 E4:.25 A4:.25 B4:.75 E4:.25 C5:.25 B4:.25 A4:1.5 r:1.5', 'Am Am Am E Am Am Am E Am Am'),
 'primavera': (108, 4, 'r:3 E4:1 G#4:1 G#4:1 G#4:1 F#4:.5 E4:.5 B4:2 r:.5 B4:.5 B4:.5 A4:.5 G#4:1 G#4:1 G#4:1 F#4:.5 E4:.5 B4:2 r:.5 B4:.5 B4:.5 A4:.5 G#4:1 A4:.5 B4:.5 A4:1 G#4:1 F#4:2 r:2', 'E E E E E E B'),
 'toreador': (112, 4, 'C5:1 D5:.75 C5:.25 A4:1 A4:1 A4:.75 G4:.25 A4:.75 A#4:.25 A4:2 A#4:1 G4:.75 C5:.25 A4:2 F4:1 D4:.75 G4:.25 C4:2', 'F F C C'),
 'mobile': (138, 3, 'F#4:1 F#4:1 F#4:1 A#4:1.5 G#4:.5 E4:1 E4:1 E4:1 E4:1 G#4:1.5 F#4:.5 D#4:1 F#4:1 F#4:1 F#4:1 A#4:1.5 G#4:.5 E4:1 E4:1 E4:1 E4:1 G#4:1.5 F#4:.5 D#4:1', 'B F# F# B B F# F# B'),
 'astro': (96, 3, 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3', 'C C C C G G C C F F C C'),
 'saints': (176, 4, 'r:1 C4:1 E4:1 F4:1 G4:4 r:1 C4:1 E4:1 F4:1 G4:4 r:1 C4:1 E4:1 F4:1 G4:2 E4:2 C4:2 E4:2 D4:4', 'C C C C C C C G'),
 'auguri': (112, 3, 'r:2 C4:.75 C4:.25 D4:1 C4:1 F4:1 E4:2 C4:.75 C4:.25 D4:1 C4:1 G4:1 F4:2 C4:.75 C4:.25 C5:1 A4:1 F4:1 E4:1 D4:1 A#4:.75 A#4:.25 A4:1 F4:1 G4:1 F4:3', 'F F C C F F A# C F'),
 'danubio': (168, 3, 'r:2 D4:1 D4:1 F#4:1 A4:1 A4:2 A5:1 A5:2 F#5:1 F#5:2 D4:1 D4:1 F#4:1 A4:1 A4:2 A5:1 A5:2 G5:1 G5:2 C#4:1 C#4:1 E4:1 B4:1 B4:2 B5:1 B5:2 G5:1 G5:2 r:1', 'D D D D D D D A A A A A A'),
 'cancan': (144, 4, 'C4:2 D4:.5 F4:.5 E4:.5 D4:.5 G4:1 G4:1 G4:.5 A4:.5 E4:.5 F4:.5 D4:1 D4:1 D4:.5 F4:.5 E4:.5 D4:.5 C4:.5 C5:.5 B4:.5 A4:.5 G4:.5 F4:.5 E4:.5 D4:.5', 'C C G C'),
 'fattoria': (132, 4, 'G4:1 G4:1 G4:1 D4:1 E4:1 E4:1 D4:2 B4:1 B4:1 A4:1 A4:1 G4:3 D4:1 G4:1 G4:1 G4:1 D4:1 E4:1 E4:1 D4:2 B4:1 B4:1 A4:1 A4:1 G4:4', 'G C D G G C D G'),
 'cucaracha': (126, 4, 'r:2.5 C4:.5 C4:.5 C4:.5 F4:1.5 A4:1 C4:.5 C4:.5 C4:.5 F4:1.5 A4:1.5 r:1 F4:.5 F4:.5 E4:.5 E4:.5 D4:.5 D4:.5 C4:1', 'F F F C'),
 'turca': (120, 2, 'B4:.25 A4:.25 G#4:.25 A4:.25 C5:.5 r:.5 D5:.25 C5:.25 B4:.25 C5:.25 E5:.5 r:.5 F5:.25 E5:.25 D#5:.25 E5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 C6:1', 'Am Am Am Am'),
 'serenata': (132, 4, 'G4:1 r:.5 D4:.5 G4:1 r:.5 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5:1 r:1 C5:1 r:.5 A4:.5 C5:1 r:.5 A4:.5 C5:.5 A4:.5 F#4:.5 A4:.5 D4:1 r:1', 'G G D D'),
 'tell': (152, 4, 'G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 D5:.5 E5:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 E5:.25 E5:.25 D5:.5 B4:.5 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 D5:.5 E5:.5 C5:.25 E5:.25 G5:1.25 F5:.25 E5:.25 D5:.25 C5:.5 E5:.5 C5:.5', 'C G C C'),
 'ninna': (84, 3, 'r:2 E4:.5 E4:.5 G4:1.5 E4:.5 E4:1 G4:2 E4:.5 G4:.5 C5:1 B4:1.5 A4:.5 A4:1 G4:1 D4:.5 E4:.5 F4:1 D4:1 D4:.5 E4:.5 F4:2 D4:.5 F4:.5 B4:.5 A4:.5 G4:1 B4:1 C5:3', 'C C C F G G G G C'),
}
SEM = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): return 12*(int(n[-1]) + 1) + SEM[n[0]] + (1 if '#' in n else 0)
def accordo(a): r = SEM[a[0]] + ('#' in a); return r, [0, 3 if a.endswith('m') else 4, 7]
STRATO = 6.0
def canzone(nome):
    bpm, tempo, mel, acc = S[nome]; note = [(x.split(':')[0], float(x.split(':')[1])) for x in mel.split()]; acc = acc.split(); tot = sum(d for _, d in note); giro = len(acc)*tempo
    assert abs(tot - giro) < 0.01, f'{nome}: melodia {tot} quarti, accordi {giro}'
    q = 60/bpm; dur = STRATO*5 + 8; N = int((dur + 2.5)*SR); out = np.zeros((2, N)); riv = np.zeros((2, N))
    def metti(x, t, vol, pan=0., rv=.25):
        i = int(t*SR)
        if t >= dur or i >= N: return
        x = x[:N - i]; l, r = np.cos((pan + 1)*np.pi/4), np.sin((pan + 1)*np.pi/4); out[0, i:i+len(x)] += x*vol*l; out[1, i:i+len(x)] += x*vol*r; riv[0, i:i+len(x)] += x*vol*l*rv; riv[1, i:i+len(x)] += x*vol*r*rv
    giri = int(np.ceil(dur/(giro*q)))
    terzina = tempo in (3, 1.5)
    for g in range(giri):
        t0 = g*giro*q
        for k, a in enumerate(acc):
            r, tri = accordo(a); t = t0 + k*tempo*q; b0 = 36 + r if r < 8 else 24 + r
            # 1: contrabbasso
            metti(basso(b0, q*min(1.5, tempo)), t, .95, 0, .08)
            if tempo == 4: metti(basso(b0 + 7 if b0 < 40 else b0 - 5, q*1.2), t + 2*q, .8, 0, .08)
            # 2: percussioni
            if t >= STRATO - .01 or t + tempo*q > STRATO:
                passo = .5 if tempo == 1.5 else 1
                for j in np.arange(0, tempo, passo):
                    if t + j*q < STRATO - .02: continue
                    forte = j == 0 or (tempo == 4 and j == 2)
                    if forte: metti(cassa(), t + j*q, .5, 0, .08)
                    else: metti(rullante(), t + j*q, .2, .1, .2)
                    metti(piatto(.04), t + (j + passo/2)*q, .12, .4)
            # 3: ukulele, gli accordi
            for j in (np.arange(1, tempo) if tempo >= 2 else (.5, 1.)):
                if t + j*q >= STRATO*2 - .02:
                    for h, n in enumerate(tri): metti(ukulele(60 + (r + n) % 12, .4), t + j*q + h*.012, .28, .4, .2)
        # 4: marimba, solo le note che cadono sui tempi forti; 5: la melodia intera
        t = t0; pos = 0.
        for n, d in note:
            if n != 'r':
                m = midi(n); intero = t >= STRATO*4 - .02
                if STRATO*3 - .02 <= t and not intero and abs(pos % (1 if tempo > 2 else .5)) < .01: metti(marimba(m + 12, .7), t, .42, -.3, .4)
                if intero: metti(ottoni(m if m > 62 else m, d*q*.95, .8), t, .38, 0, .3); metti(fischio(m, d*q*.95), t, .16, .2, .4); metti(campanelli(m, .8), t, .12, -.3, .4)
            t += d*q; pos += d
    n = int(1.6*SR)
    for c in range(2):
        ir = filtro(rng.normal(size=n), 5000)*np.exp(-np.arange(n)/SR*6); ir /= np.sqrt((ir**2).sum()); L = 1 << 21; out[c] += np.fft.irfft(np.fft.rfft(riv[c], L)*np.fft.rfft(ir, L), L)[:N]
    # il primo strumento da solo deve già sentirsi bene
    env = np.interp(np.arange(N)/SR, [0, STRATO, STRATO*2, STRATO*3, STRATO*4], [1.5, 1.3, 1.15, 1.05, 1]); salva('canzone-' + nome, out*env, kb=64)

def effetti():
    b = M.scena(4)   # la fila di tessere che cade
    for k in range(46): b.metti(tessera(.8 + .5*k/46 + rng.uniform(-.05, .05)), .05 + k*.052, .6 + .4*(k % 3 == 0), -.9 + 1.8*k/46, .25)
    salva('fila', b.chiudi(.7)[:, :int(3*SR)])
    b = M.scena(3)   # una tessera gigante che si abbatte
    t = tt(.5); b.metti(sfuma(filtro(rng.normal(size=len(t)), [200, 1500], 'band')*(t/.5)**2, .02, .02), 0, .5); b.metti(cassa(), .5, 1.6, 0, .3); b.metti(rumore(.3, [200, 2500], 18), .5, 1., 0, .4); b.metti(tessera(.5), .5, 1.2, 0, .3)
    for k, n in enumerate((72, 76, 79, 84)): b.metti(campanelli(n, 1), .55 + k*.07, .3, -.4 + k*.3, .5)
    salva('tonfo', b.chiudi(1.1)[:, :int(2.2*SR)])
    b = M.scena(3)   # sbagliato: la molla che cede
    t = tt(.9); b.metti(np.sin(2*np.pi*np.cumsum(420*np.exp(-t*2.2)*(1 + .25*np.sin(2*np.pi*13*t)))/SR)*np.exp(-t*2.5), 0, .9, 0, .2); b.metti(cassa(), .75, .8, 0, .2)
    salva('boing', b.chiudi(.7)[:, :int(1.4*SR)])
    b = M.scena(2)   # pulsante di prenotazione
    for n in (67, 72, 76): b.metti(organetto(n, .32), 0, .3, 0, .2)
    b.metti(cassa(), 0, .6); salva('prenota', b.chiudi(.5)[:, :int(.7*SR)])
    b = M.scena(3)   # apertura di ogni gioco
    for k, n in enumerate((60, 64, 67, 72, 76, 79, 84)): b.metti(marimba(n, .5), k*.07, .6, -.6 + k*.2, .3)
    for n in (48, 60, 64, 67, 72, 76): b.metti(ottoni(n, .9, 1.2), .55, .22, (n - 62)/30, .4)
    b.metti(rumore(1.2, 5000, 4, 'high'), .55, .35, 0, .4); b.metti(cassa(), .55, 1); salva('sigla', b.chiudi(1.3)[:, :int(2.4*SR)])
    b = M.scena(5)   # fuochi d'artificio
    for k in range(6):
        q = .1 + k*.55 + rng.random()*.2; p = rng.uniform(-.8, .8); t = tt(.35); b.metti(np.sin(2*np.pi*np.cumsum(700 + 2200*t/.35)/SR)*(1 - t/.35), q, .12, p, .4)
        b.metti(filtro(rng.normal(size=int(.9*SR)), 500)*np.exp(-tt(.9)*6), q + .36, 1.6, p, .5)
        for j in range(14): b.metti(rumore(.05, [3000, 9000], 90), q + .45 + rng.random()*.6, .2, np.clip(p + rng.uniform(-.3, .3), -1, 1), .4)
    salva('fuochi', b.chiudi(1.5)[:, :int(4.6*SR)])
    b = M.scena(2); b.metti(tessera(1), 0, 1, 0, .2); b.metti(tessera(1.15), .07, .6, .2, .2); salva('tessera', b.chiudi(.4)[:, :int(.5*SR)])

if __name__ == '__main__':
    tutto = dict(attesa=attesa, gioco=gioco, intesa=intesa, finale=finale, vittoria=vittoria, effetti=effetti, **{k: (lambda k=k: canzone(k)) for k in S})
    for n in sys.argv[1:] or tutto: tutto[n]()
