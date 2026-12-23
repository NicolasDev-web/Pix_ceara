#!/usr/bin/env python3
"""Trilha do vídeo "Quais estados mais usam o Pix?": hip hop lo-fi (104 BPM, Lá menor) sintetizado em Python puro.
Versão de scripts/video/musica.py com o arranjo das cenas do Brasil. Os compassos de cada parte vêm das
seções do roteiro.json (compasso = 2,3077 s; 15 compassos = 34,6 s). Estrutura com o roteiro atual:
 0-1 abertura (intro) | 2-3 o tamanho | 4-7 corrida (energia subindo, tiques a cada ano; riser no fim)
 8-10 pódio (DROP com impacto e ding) | 11-12 e o seu? (melodia) | 13-14 convite e acorde final.
Uso: python3 musica.py roteiro.json trilha.wav"""
import json, math, random, wave, sys
from array import array

SR = 44100
R = json.load(open(sys.argv[1]))
BAR = R['compasso']; BEAT = BAR / 4; STEP = BAR / 16
NBARS = round(R['duracao'] / BAR); N = int(R['duracao'] * SR)
# compasso em que cada cena começa (c0..c5)
SB = {k: round(v / BAR) for k, v in R['secoes'].items()}
rng = random.Random(7)
TAU = 2 * math.pi

# ---------------------------------------------------------------- mixagem (listas de floats)
def nova(): return [0.0] * N
def soma(buf, snd, t, g=1.0):
    a = int(t * SR)
    if a >= N or a + len(snd) <= 0: return
    if a < 0: snd = snd[-a:]; a = 0
    b = min(N, a + len(snd)); seg = snd[:b - a]
    buf[a:b] = [x + y * g for x, y in zip(buf[a:b], seg)]
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- sons
cache = {}
def memo(chave, f):
    if chave not in cache: cache[chave] = f()
    return cache[chave]

def kick(v=1.0):
    def f():
        n = int(.5 * SR); out = []; ph = 0.0
        for i in range(n):
            t = i / SR; fr = 46 + 120 * math.exp(-t * 30); ph += TAU * fr / SR
            s = math.sin(ph) * math.exp(-t * 6.5) + (rng.random() - .5) * .35 * math.exp(-t * 140)
            out.append(math.tanh(s * 1.7) * .95)
        return out
    return memo('k', f)

def snare():
    def f():
        n = int(.3 * SR); out = []; prev = 0.0
        for i in range(n):
            t = i / SR; r = rng.random() * 2 - 1; hp = r - prev * .55; prev = r
            s = hp * math.exp(-t * 21) * .75 + math.sin(TAU * 188 * t) * math.exp(-t * 30) * .5
            out.append(s * .9)
        return out
    return memo('s', f)

def clap():
    def f():
        n = int(.28 * SR); out = [0.0] * n
        for off in (0, .011, .022):
            a = int(off * SR)
            for i in range(int(.12 * SR)):
                if a + i < n: out[a + i] += (rng.random() * 2 - 1) * math.exp(-i / SR * (30 if off < .022 else 16)) * .5
        return out
    return memo('c', f)

def hat(abrir=False):
    def f():
        n = int((.28 if abrir else .05) * SR); out = []; p1 = 0.0
        for i in range(n):
            t = i / SR; r = rng.random() * 2 - 1; hp = r - p1 * .9; p1 = r
            out.append(hp * math.exp(-t * (16 if abrir else 95)) * .38)
        return out
    return memo('ha' if abrir else 'hc', f)

def bass808(midi, dur):
    def f():
        n = int(dur * SR); fr = mtof(midi); out = []
        for i in range(n):
            t = i / SR
            env = min(1, t / .004) * math.exp(-t * (1.7 if dur > .8 else 3.4)) * (min(1, (dur - t) / .06) if dur - t < .06 else 1)
            s = math.sin(TAU * fr * t) + .22 * math.sin(TAU * fr * 2 * t) * math.exp(-t * 5)
            out.append(math.tanh(s * 2.1 * env) * .75)
        return out
    return memo(('b', midi, round(dur, 2)), f)

def rhodes(midi, dur=1.4):
    def f():
        n = int(dur * SR); fr = mtof(midi); out = []
        for i in range(n):
            t = i / SR
            ind = 1.5 * math.exp(-t * 4.5) + .25
            s = math.sin(TAU * fr * t + ind * math.sin(TAU * fr * t))
            s += .14 * math.sin(TAU * fr * 4 * t) * math.exp(-t * 14)
            env = (1 - math.exp(-t * 220)) * math.exp(-t * 2.3) * (min(1, (dur - t) / .1) if dur - t < .1 else 1)
            out.append(s * env * .21)
        return out
    return memo(('r', midi, round(dur, 2)), f)

def pad(midi, dur):
    def f():
        n = int(dur * SR); fr = mtof(midi); out = []
        for i in range(n):
            t = i / SR
            env = min(1, t / 0.9) * min(1, max(0, (dur - t) / 1.1))
            s = (math.sin(TAU * fr * t) + .5 * math.sin(TAU * fr * 1.004 * t) + .22 * math.sin(TAU * fr * 2 * t + .6) + .1 * math.sin(TAU * fr * 3 * t))
            out.append(s * env * .075)
        return out
    return memo(('p', midi, round(dur, 2)), f)

def pluck(midi):
    def f():
        n = int(.55 * SR); fr = mtof(midi); out = []
        for i in range(n):
            t = i / SR
            s = math.sin(TAU * fr * t) + .45 * math.sin(TAU * fr * 4 * t) * math.exp(-t * 28) + .2 * math.sin(TAU * fr * 2 * t) * math.exp(-t * 12)
            out.append(s * math.exp(-t * 7.5) * (1 - math.exp(-t * 600)) * .28)
        return out
    return memo(('m', midi), f)

def ruido_lp(n, mix=.82):
    out = []; y = 0.0
    for _ in range(n): y = y * mix + (rng.random() * 2 - 1) * (1 - mix); out.append(y)
    return out

def whoosh():
    def f():
        n = int(.75 * SR); out = []; y = 0.0; ph = 0.0
        for i in range(n):
            t = i / n; env = math.sin(math.pi * t) ** 2
            a = .55 + .4 * t; y = y * a + (rng.random() * 2 - 1) * (1 - a)
            ph += TAU * (300 + 1500 * t * t) / SR
            out.append((y * 3.5 + math.sin(ph) * .08) * env * .45)
        return out
    return memo('w', f)

def riser(dur):
    def f():
        n = int(dur * SR); out = []; ph = 0.0; p1 = 0.0
        for i in range(n):
            t = i / n; r = rng.random() * 2 - 1; hp = r - p1 * (.6 + .35 * t); p1 = r
            ph += TAU * (180 + 2600 * t ** 2) / SR
            out.append((hp * .5 + math.sin(ph) * .5) * t ** 2.2 * .32)
        return out
    return memo(('ri', dur), f)

def impacto():
    def f():
        n = int(1.6 * SR); out = []; ph = 0.0
        for i in range(n):
            t = i / SR; ph += TAU * (38 + 70 * math.exp(-t * 14)) / SR
            s = math.sin(ph) * math.exp(-t * 2.2) + (rng.random() - .5) * math.exp(-t * 9) * .6
            out.append(math.tanh(s * 1.8) * .85)
        return out
    return memo('im', f)

def tique():
    def f():
        n = int(.05 * SR); return [((rng.random() * 2 - 1) * math.exp(-i / SR * 220) * .5 + math.sin(TAU * 2300 * i / SR) * math.exp(-i / SR * 120) * .45) * .55 for i in range(n)]
    return memo('t', f)

def ding():
    def f():
        n = int(1.2 * SR); out = []
        for i in range(n):
            t = i / SR
            out.append((math.sin(TAU * 1318.5 * t) * .6 + math.sin(TAU * 1318.5 * 2.76 * t) * .2 * math.exp(-t * 9) + math.sin(TAU * 1975.5 * t) * .25 * math.exp(-t * 4)) * math.exp(-t * 3.4) * (1 - math.exp(-t * 900)) * .5)
        return out
    return memo('d', f)

def pop():
    def f():
        n = int(.22 * SR); out = []; ph = 0.0
        for i in range(n):
            t = i / SR; ph += TAU * (420 + 900 * min(1, t / .06)) / SR
            out.append(math.sin(ph) * math.exp(-t * 18) * .6)
        return out
    return memo('po', f)

# ---------------------------------------------------------------- harmonia: Am7 | Fmaj7 | Cmaj7 | G6
ACORDES = [
    {'raiz': 33, 'notas': [57, 60, 64, 67], 'penta': [69, 72, 76, 79, 74]},   # Am7  (A1, A3 C4 E4 G4)
    {'raiz': 29, 'notas': [57, 60, 64, 65], 'penta': [69, 72, 77, 76, 74]},   # Fmaj7 (F1)
    {'raiz': 36, 'notas': [55, 60, 64, 67], 'penta': [72, 76, 79, 67, 74]},   # Cmaj7 (C2)
    {'raiz': 31, 'notas': [55, 59, 62, 64], 'penta': [67, 71, 74, 76, 79]},   # G6    (G1)
]
def acorde(b): return ACORDES[b % 4]

# ---------------------------------------------------------------- arranjo por compasso
def cfg(b):
    c = dict(kick=0, snare=0, hat=0, bass=0, keys=0, pad=0, pluck=0, crack=1)
    if b < SB['c1']:                                   # abertura: entra devagar
        c.update(pad=1, keys=1)
        if b == SB['c1'] - 1: c.update(kick=1, hat=1)
    elif b < SB['c2']:                                 # o tamanho
        c.update(keys=2, kick=1, snare=1, hat=1, bass=1)
    elif b < SB['c3']:                                 # corrida: cada compasso soma uma camada
        j = b - SB['c2']
        c.update(keys=2, kick=1 if j == 0 else 2, snare=1, hat=1 if j == 0 else 2, bass=1 if j == 0 else 2, pluck=1 if j >= 2 else 0)
    elif b < SB['c4']:                                 # pódio: DROP
        c.update(keys=2, kick=2, snare=1, hat=2, bass=2, pluck=2)
    elif b < SB['c5']:                                 # e o seu?: melodia sobre uma batida mais leve
        c.update(keys=2, kick=1, snare=1, hat=1, bass=2, pluck=2)
    elif b < NBARS - 1:                                # convite
        c.update(keys=2, kick=1, snare=1, hat=1, bass=1)
    else:                                              # acorde final
        c.update(pad=1, keys=1)
    return c

# viradinha no último compasso antes de cada cena (da corrida em diante); antes do drop, a bateria para no último tempo
VIRADAS = {SB[k] - 1 for k in ('c2', 'c3', 'c4', 'c5')}
PAUSA = SB['c3'] - 1

KICK = {1: [0, 10], 2: [0, 3, 7, 10]}
SNARE = [4, 12]
def stepT(b, s, swing=0.0):
    return b * BAR + s * STEP + (STEP * swing if s % 2 else 0)

drums, bass, harm, fx, kicks = nova(), nova(), nova(), nova(), []
for b in range(NBARS):
    c = cfg(b); ch = acorde(b); t0 = b * BAR
    # ----- bateria
    if c['kick']:
        for s in KICK[c['kick']]:
            if b == PAUSA and s >= 12: continue
            soma(drums, kick(), stepT(b, s), 1.0 if s == 0 else .82); kicks.append(stepT(b, s))
    if c['snare']:
        for s in SNARE:
            soma(drums, snare(), stepT(b, s, 0), .95); soma(drums, clap(), stepT(b, s), .38)
        if b in VIRADAS:
            for k, s in enumerate((13, 14, 15)): soma(drums, snare(), stepT(b, s), .35 + .18 * k)   # viradinha
        if c['kick'] == 2 and b % 2 == 1: soma(drums, snare(), stepT(b, 15), .3)                  # ghost
    if c['hat']:
        passo = 2 if c['hat'] == 1 else 1
        for s in range(0, 16, passo):
            if b == PAUSA and s >= 12: continue
            v = (1.0 if s % 4 == 0 else .55 if s % 2 == 0 else .38) * (.85 + .3 * rng.random())
            soma(drums, hat(), stepT(b, s, .22 if c['hat'] >= 2 else 0), v * (.7 if c['hat'] == 1 else 1))
        if c['hat'] >= 2 and b != PAUSA: soma(drums, hat(True), stepT(b, 14), .55)
    # ----- baixo 808 (raiz do acorde)
    if c['bass']:
        r = ch['raiz'] + (12 if c['bass'] == 1 and False else 0)
        if c['bass'] == 1: soma(bass, bass808(r, BAR * .9), t0, .95)
        else:
            soma(bass, bass808(r, STEP * 6.5), stepT(b, 0), 1.0)
            soma(bass, bass808(r, STEP * 2.6), stepT(b, 10), .8)
            soma(bass, bass808(r + (7 if b % 2 else 12), STEP * 1.8), stepT(b, 14), .65)
    # ----- pad
    if c['pad']:
        for m in ch['notas'][:3]: soma(harm, pad(m - 12, BAR * 1.04), t0, 1.0)
    # ----- piano elétrico
    if c['keys'] == 1:
        for k, m in enumerate(ch['notas']): soma(harm, rhodes(m, 2.3), t0 + k * .09, .8)
    elif c['keys'] == 2:
        for s, g, dur in ((0, 1.0, 1.1), (6, .75, .6), (10, .85, .9)):
            for k, m in enumerate(ch['notas']): soma(harm, rhodes(m, dur), stepT(b, s, .08) + k * .012, g)
    # ----- pluck: arpejo que sobe (crescimento) / melodia brincalhona (busca)
    if c['pluck'] == 1:
        sobe = b == SB['c3'] - 1                       # último compasso da corrida: o arpejo sobe uma oitava na metade
        for k in range(8):
            m = ch['notas'][k % 4] + 12 + (12 if sobe and k >= 4 else 0)
            soma(harm, pluck(m), stepT(b, k * 2), .75 + .05 * k)
    if c['pluck'] == 2:
        padrao = [0, 3, 6, 8, 11, 14] if b % 2 == 0 else [0, 2, 4, 7, 10, 12, 15]
        for k, s in enumerate(padrao):
            m = ch['penta'][(k * 2 + b) % 5]; soma(harm, pluck(m), stepT(b, s, .1), .9 if k % 3 == 0 else .62)
    # ----- crepitar de vinil
    if c['crack']:
        for _ in range(26):
            soma(fx, [rng.random() * 2 - 1 for _ in range(rng.randint(8, 30))], t0 + rng.random() * BAR, .05 + .05 * rng.random())

# ----- efeitos pontuais do roteiro
for e in R['sfx']:
    tp, t = e['tipo'], e['t']
    if tp == 'whoosh': soma(fx, whoosh(), t, .75)
    elif tp == 'riser': soma(fx, riser(e.get('dur', 2.5)), t, 1.0)
    elif tp == 'impacto': soma(fx, impacto(), t, .9); soma(fx, hat(True), t, .8)
    elif tp == 'tique': soma(fx, tique(), t, .8)
    elif tp == 'ding': soma(fx, ding(), t, .7)
    elif tp == 'pop': soma(fx, pop(), t, .8)
# acorde final com brilho
FIM = (NBARS - 1) * BAR
for k, m in enumerate(acorde(NBARS - 1)['notas'] + [81]): soma(harm, rhodes(m, 2.4), FIM + k * .06, .9 if m < 80 else .55)
soma(bass, bass808(acorde(NBARS - 1)['raiz'], 2.4), FIM, .9)
soma(drums, kick(), FIM, .9)

# ---------------------------------------------------------------- sidechain (harmonia respira com o bumbo) e eco
duck = [1.0] * N
for t in kicks:
    a = int(t * SR)
    for i in range(min(int(.28 * SR), N - a)):
        g = 1 - .55 * math.exp(-i / SR * 11); duck[a + i] = min(duck[a + i], g)
harm = [h * d for h, d in zip(harm, duck)]
# eco em colcheia pontuada, só na harmonia (estéreo largo)
atraso = int(BEAT * .75 * SR)
eco = [0.0] * N
for i in range(atraso, N): eco[i] = harm[i - atraso] * .3 + eco[i - atraso] * .0
# ---------------------------------------------------------------- master estéreo
L = array('h'); Rr = array('h')
fade_out = int(1.6 * SR); fade_in = int(.04 * SR)
mono = [0.0] * N
for i in range(N):
    mono[i] = drums[i] * .95 + bass[i] * .78 + harm[i] * 1.0 + fx[i] * .8
# calor lo-fi: passa-baixa suave
y = 0.0; lp = []
for x in mono: y += (x - y) * .72; lp.append(y)
pk = 1e-9
sat = [math.tanh(x * 1.15) for x in lp]
amp = max(abs(x) for x in sat)
amp = 0.89 / amp
saida = array('h')
for i in range(N):
    g = amp * min(1, i / fade_in) * min(1, (N - i) / fade_out)
    l = sat[i] * g + eco[i] * .5 * amp
    r = sat[i] * g + (eco[i - atraso] if i >= atraso else 0) * .38 * amp
    saida.append(max(-32767, min(32767, int(l * 32767)))); saida.append(max(-32767, min(32767, int(r * 32767))))
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(saida.tobytes()); w.close()
print('ok', sys.argv[2], R['duracao'], 's', NBARS, 'compassos')
