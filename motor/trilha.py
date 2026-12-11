"""Compõe a trilha e os efeitos (tudo sintetizado aqui), junta a narração e gera build/audio.wav.

Usa build/timeline.json (gerado por narrar.py) e build/sons.json (gerado por render.mjs).
Uso: python motor/trilha.py <pasta-do-projeto>
"""

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

PROJECT = Path(sys.argv[1]).resolve()
BUILD = PROJECT / "build"
SR = 48000
BEAT = 60 / 104

timeline = json.loads((BUILD / "timeline.json").read_text(encoding="utf-8"))
sounds = json.loads((BUILD / "sons.json").read_text(encoding="utf-8"))
TOTAL = timeline["total"]
N = int(round(TOTAL * SR))
rng = np.random.default_rng(7)


def clock(seconds):
    return np.arange(int(seconds * SR)) / SR


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def filtered(signal, kind, freq, order=2):
    return sosfilt(butter(order, freq, kind, fs=SR, output="sos"), signal, axis=0)


def noise(n):
    return rng.standard_normal(n) * 0.35


def fade(n, attack, release):
    env = np.ones(n)
    a, r = min(int(attack * SR), n), min(int(release * SR), n)
    if a:
        env[:a] = np.linspace(0, 1, a)
    if r:
        env[-r:] *= np.linspace(1, 0, r)
    return env


def sweep(freq):
    """Senoide com frequência variável (um valor por amostra)."""
    return np.sin(2 * np.pi * np.cumsum(freq) / SR)


def place(bus, signal, at, gain=1.0, pan=0.0):
    if signal.ndim == 1:
        angle = (pan + 1) * np.pi / 4
        signal = np.stack([signal * np.cos(angle), signal * np.sin(angle)], axis=1) * np.sqrt(2)
    start = int(round(at * SR))
    if start < 0:
        signal, start = signal[-start:], 0
    end = min(start + len(signal), N)
    if end > start:
        bus[start:end] += gain * signal[: end - start]


# ---------------------------------------------------------------- instrumentos
def pad(notes, length, cutoff=1500):
    t = clock(length)
    out = np.zeros((len(t), 2))
    for note in notes:
        for channel, detune in enumerate((-0.08, 0.08)):
            for offset in (detune, -detune * 0.4):
                f = hz(note + offset)
                phase = rng.uniform(0, 2 * np.pi)
                out[:, channel] += sum(np.sin(2 * np.pi * f * k * t + phase * k) / k**1.7 for k in range(1, 7))
    out /= len(notes) * 2
    return filtered(out, "low", cutoff) * fade(len(t), 0.35, 0.55)[:, None]


def pluck(note, length=0.55, tau=0.14):
    t = clock(length)
    f = hz(note)
    wave = (
        np.sin(2 * np.pi * f * t)
        + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.06)
        + 0.15 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.04)
    )
    return wave * np.exp(-t / tau) * fade(len(t), 0.004, 0.03)


def bass(note, length):
    t = clock(length)
    f = hz(note)
    wave = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(4 * np.pi * f * t)
    return wave * (0.65 + 0.35 * np.exp(-t / 0.2)) * fade(len(t), 0.01, 0.07)


def kick():
    t = clock(0.34)
    return sweep(48 + 95 * np.exp(-t / 0.025)) * np.exp(-t / 0.11) * fade(len(t), 0.002, 0.05)


def clap():
    t = clock(0.22)
    return filtered(noise(len(t)), "bandpass", [900, 3600]) * np.exp(-t / 0.05) * fade(len(t), 0.002, 0.04)


def hat():
    t = clock(0.08)
    return filtered(noise(len(t)), "high", 7600) * np.exp(-t / 0.018)


# ---------------------------------------------------------------- música
def first_start(*kinds, default):
    return next((s["start"] for s in timeline["scenes"] if s["tipo"] in kinds), default)


pads, keys, low, drums = (np.zeros((N, 2)) for _ in range(4))
ending = first_start("final", default=max(TOTAL - 4, 0))
reveal = first_start("revelacao", default=first_start("tela", "passos", default=0.0))
problem = min(first_start("problema", default=reveal), reveal)
product = next((s["start"] for s in timeline["scenes"] if s["tipo"] in ("tela", "passos") and s["start"] >= reveal), reveal)
breakdowns = [s["start"] for s in timeline["scenes"] if s["tipo"] == "passos"]

# Abertura em tom menor, com um relógio que aperta no trecho do problema.
middle = problem + (reveal - problem) / 2
for start, end, chord in [
    (0.0, problem, [45, 52, 57, 60, 64]),
    (problem, middle, [38, 50, 53, 57, 62]),
    (middle, reveal, [40, 52, 56, 59, 64]),
]:
    if end - start > 0.2:
        place(pads, pad(chord, end - start + 0.4, 950), start, 0.9)
at = 0.5
while at < reveal - 0.2:
    urgent = at >= problem and problem < reveal
    tick = np.sin(2 * np.pi * 2600 * clock(0.04)) * np.exp(-clock(0.04) / 0.007)
    place(drums, tick, at, 0.16 if urgent else 0.09, pan=0.25 if int(at / BEAT * 2) % 2 else -0.25)
    if urgent:
        place(low, bass(33, BEAT * 0.45), at, 0.35)
    at += BEAT / 2 if urgent else BEAT

if reveal >= 1.7:
    riser_t = clock(1.7)
    rise_curve = (riser_t / 1.7) ** 2.4
    riser = filtered(noise(len(riser_t)), "high", 1800) * rise_curve + 0.12 * sweep(220 + 700 * rise_curve) * rise_curve
    place(drums, riser * fade(len(riser_t), 0.01, 0.03), reveal - 1.7, 0.55)

# Corpo do vídeo em tom maior: C, G, Am, F.
progression = [
    (36, [60, 64, 67, 72]),
    (31, [59, 62, 67, 71]),
    (33, [60, 64, 69, 72]),
    (29, [60, 65, 69, 72]),
]
arpeggio = [0, 1, 2, 3, 2, 1, 2, 3]
beat = 0
while (at := reveal + beat * BEAT) < ending - 0.05:
    root, chord = progression[(beat // 4) % 4]
    position = beat % 4
    # A bateria para no começo das cenas de automação e volta em seguida.
    breakdown = any(start <= at < start + 2.4 for start in breakdowns)
    if position == 0:
        length = min(4 * BEAT, ending - at)
        place(pads, pad([n - 12 for n in chord[:3]] + [chord[1]], length + 0.45, 1700), at, 0.8)
    for half in (0, 1):
        when = at + half * BEAT / 2
        note = chord[arpeggio[position * 2 + half]]
        place(keys, pluck(note), when, 0.30 if half == 0 else 0.22, pan=-0.45 if half == 0 else 0.45)
    if not breakdown:
        place(drums, kick(), at, 0.60)
        place(low, bass(root + 12 if root < 33 else root, BEAT * 0.7), at, 0.42)
        if position in (1, 3):
            place(low, bass(root + 12, BEAT * 0.3), at + BEAT / 2, 0.22)
        if at >= product:
            if position in (1, 3):
                place(drums, clap(), at, 0.32)
            place(drums, hat(), at + BEAT / 2, 0.22, pan=0.3)
    beat += 1

# Acorde final, que se apaga junto com a imagem.
place(pads, pad([48, 55, 60, 62, 64, 67], max(TOTAL - ending, 1), 2000), ending, 1.1)
place(low, bass(36, 3.2) * np.exp(-clock(3.2) / 1.4), ending, 0.5)
for i, note in enumerate([60, 64, 67, 72, 74, 76, 79]):
    place(keys, pluck(note, 1.6, 0.5), ending + 0.2 + i * BEAT / 2, 0.24, pan=(-1) ** i * 0.4)

echo = np.zeros_like(keys)
delay = int(BEAT * 0.75 * SR)
echo[delay:] = keys[:-delay, ::-1] * 0.32
keys += echo

music = pads * 0.55 + keys * 0.75 + low * 0.7 + drums * 0.8
impulse_t = clock(1.4)
impulse = np.stack([noise(len(impulse_t)), noise(len(impulse_t))], axis=1) * np.exp(-impulse_t / 0.35)[:, None]
impulse /= np.sqrt((impulse**2).sum(axis=0))
wet = fftconvolve(pads * 0.55 + keys * 0.75, impulse, axes=0)[:N]
music = music + wet * 0.22


# ---------------------------------------------------------------- efeitos
def effect(kind):
    """Devolve (sinal, volume) do efeito pedido pela animação."""
    if kind == "pop":
        t = clock(0.13)
        return sweep(380 + 560 * t / 0.13) * np.exp(-t / 0.038) * fade(len(t), 0.003, 0.02), 0.17
    if kind == "blip":
        t = clock(0.22)
        return np.sin(2 * np.pi * 880 * t) * np.exp(-t / 0.06) * fade(len(t), 0.004, 0.03), 0.05
    if kind == "tick":
        t = clock(0.05)
        return (np.sin(2 * np.pi * 2100 * t) + noise(len(t))) * np.exp(-t / 0.008), 0.13
    if kind == "click":
        out = np.zeros(int(0.13 * SR))
        for offset, level in ((0.0, 1.0), (0.075, 0.6)):
            t = clock(0.03)
            burst = filtered(noise(len(t)), "bandpass", [1400, 6500]) * 2.2 + 0.5 * np.sin(2 * np.pi * 1750 * t)
            i = int(offset * SR)
            out[i : i + len(t)] += burst * np.exp(-t / 0.005) * level
        return out, 0.42
    if kind == "shutter":
        out = np.zeros(int(0.18 * SR))
        for offset in (0.0, 0.095):
            t = clock(0.05)
            i = int(offset * SR)
            out[i : i + len(t)] += filtered(noise(len(t)), "bandpass", [1800, 8000]) * np.exp(-t / 0.013)
        return out, 0.60
    if kind == "success":
        out = np.zeros(int(0.8 * SR))
        for offset, note in ((0.0, 76), (0.1, 83)):
            tone = pluck(note, 0.65, 0.2)
            i = int(offset * SR)
            out[i : i + len(tone)] += tone
        return out, 0.15
    if kind == "whoosh":
        t = clock(0.6)
        bell = np.sin(np.pi * t / 0.6) ** 2.5
        dull = filtered(noise(len(t)), "bandpass", [250, 1200])
        bright = filtered(noise(len(t)), "bandpass", [1200, 5000])
        mix = np.clip(t / 0.45, 0, 1)
        return (dull * (1 - mix) + bright * mix) * bell, 0.30
    if kind == "suck":
        t = clock(0.42)
        grow = (t / 0.42) ** 3
        return (filtered(noise(len(t)), "bandpass", [500, 3500]) * grow + 0.15 * sweep(150 + 500 * grow) * grow) * fade(len(t), 0.01, 0.02), 0.38
    if kind == "impact":
        t = clock(1.7)
        boom = sweep(40 + 65 * np.exp(-t / 0.08)) * np.exp(-t / 0.45)
        crash = filtered(noise(len(t)), "high", 3500) * np.exp(-t / 0.4) * 0.35
        return (boom + crash) * fade(len(t), 0.003, 0.2), 0.48
    if kind == "count":
        out = np.zeros(int(1.5 * SR))
        for k in range(18):
            # Os estalos desaceleram, como um texto sendo digitado.
            offset = 1.4 * (1 - (1 - k / 18) ** (1 / 3))
            t = clock(0.03)
            i = int(offset * SR)
            out[i : i + len(t)] += np.sin(2 * np.pi * (1300 + 40 * k) * t) * np.exp(-t / 0.006)
        return out, 0.09
    raise ValueError(f"efeito desconhecido: {kind}")


effects = np.zeros((N, 2))
for sound in sounds:
    signal, volume = effect(sound["type"])
    # A troca de cena soa um pouco antes do corte, para o pico cair nele.
    lead = 0.18 if sound["type"] == "whoosh" else 0.0
    place(effects, signal, sound["t"] - lead, volume)

# ---------------------------------------------------------------- narração e mixagem
voice = np.zeros(N)
for scene in timeline["scenes"]:
    samples, rate = sf.read(BUILD / "voz" / f"{scene['id']}.wav")
    samples = resample_poly(samples, SR, rate)
    start = int(scene["voiceAt"] * SR)
    end = min(start + len(samples), N)
    voice[start:end] += samples[: end - start]
voice = filtered(voice, "high", 70)


def rms_db(signal):
    return 20 * np.log10(np.sqrt(np.mean(signal**2)) + 1e-12)


speaking = np.abs(voice) > 0.01
voice *= 10 ** ((-18 - rms_db(voice[speaking])) / 20)
body = slice(int(product * SR), int(ending * SR)) if ending - product > 2 else slice(0, N)
music *= 10 ** ((-24 - rms_db(music[body])) / 20)

# A música abaixa enquanto há fala e volta devagar nas pausas.
FRAME = SR // 100
level = np.array([np.abs(voice[i : i + FRAME]).max() for i in range(0, N, FRAME)])
envelope = np.zeros(len(level))
current = 0.0
for i, active in enumerate(level > 0.03):
    current += (0.25 if active > current else 0.035) * (active - current)
    envelope[i] = current
duck = 1 - 0.5 * np.interp(np.arange(N), np.arange(len(level)) * FRAME, envelope)

mix = voice[:, None] + music * duck[:, None] + effects * 0.8
mix *= (fade(N, 0.05, 1.8))[:, None]
peak = np.abs(mix).max()
if peak > 0.97:
    mix *= 0.97 / peak
sf.write(BUILD / "audio.wav", mix, SR, subtype="PCM_24")
print(f"ok: trilha de {len(mix) / SR:.1f}s")
