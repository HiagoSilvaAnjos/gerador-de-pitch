"""Gera a narração de cada cena e a linha do tempo do vídeo.

Usa as vozes online da Microsoft (edge-tts): o texto de cada fala é enviado ao serviço.
Uso: python motor/narrar.py <pasta-do-projeto>
"""

import asyncio
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import edge_tts
import numpy as np
import soundfile as sf

if len(sys.argv) < 2:
    sys.exit("uso: python motor/narrar.py <pasta-do-projeto>")
PROJECT = Path(sys.argv[1]).resolve()
OUT = PROJECT / "build" / "voz"
OUT.mkdir(parents=True, exist_ok=True)
RATE = 48000

# Segundos de respiro antes e depois da fala, por tipo de cena. A cena pode trocar com "respiro": [antes, depois].
PADDING = {"gancho": (0.7, 0.45), "problema": (0.35, 0.7), "revelacao": (0.7, 0.55), "final": (0.5, 2.4)}
DEFAULT_PADDING = (0.35, 0.8)

script = json.loads((PROJECT / "video.json").read_text(encoding="utf-8"))
voice = script.get("voz", {}).get("nome", "pt-BR-ThalitaMultilingualNeural")
speed = script.get("voz", {}).get("velocidade", "+5%")

ids = [scene["id"] for scene in script["cenas"]]
if len(ids) != len(set(ids)):
    sys.exit("video.json: há cenas com o mesmo id")


async def speak(text, target):
    """Grava a fala e devolve o instante em que cada palavra começa."""
    words = []
    stream = edge_tts.Communicate(text, voice, rate=speed, boundary="WordBoundary").stream()
    with open(target, "wb") as file:
        async for chunk in stream:
            if chunk["type"] == "audio":
                file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"t": chunk["offset"] / 1e7, "text": chunk["text"]})
    return words


def record(scene):
    """Gera a fala da cena, ou reaproveita a anterior se o texto e a voz não mudaram."""
    text = scene.get("fala", scene["narracao"])
    key = hashlib.sha1(f"{voice}|{speed}|{text}".encode()).hexdigest()
    wav = OUT / f"{scene['id']}.wav"
    cache = OUT / f"{scene['id']}.json"
    if wav.exists() and cache.exists():
        saved = json.loads(cache.read_text(encoding="utf-8"))
        if saved["key"] == key:
            return saved

    mp3 = OUT / f"{scene['id']}.mp3"
    words = asyncio.run(speak(text, mp3))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", str(RATE), str(wav)], check=True)

    # Corta o silêncio das pontas.
    samples, rate = sf.read(wav)
    loud = np.flatnonzero(np.abs(samples) > 0.008)
    start = max(loud[0] - int(0.03 * rate), 0)
    end = min(loud[-1] + int(0.15 * rate), len(samples))
    sf.write(wav, samples[start:end], rate)

    saved = {
        "key": key,
        "speech": round((end - start) / rate, 3),
        "words": [{"t": round(max(w["t"] - start / rate, 0), 3), "text": w["text"]} for w in words],
    }
    cache.write_text(json.dumps(saved, ensure_ascii=False), encoding="utf-8")
    return saved


timeline = []
cursor = 0.0
for scene in script["cenas"]:
    take = record(scene)
    before, after = scene.get("respiro") or PADDING.get(scene["tipo"], DEFAULT_PADDING)
    duration = round((before + take["speech"] + after) * 30) / 30
    timeline.append(
        {
            "id": scene["id"],
            "tipo": scene["tipo"],
            "start": round(cursor, 3),
            "dur": round(duration, 3),
            "voiceAt": round(cursor + before, 3),
            "speech": take["speech"],
            "words": take["words"],
        }
    )
    cursor += duration
    print(f"{scene['id']:14s} fala {take['speech']:5.2f}s  cena {duration:5.2f}s")

(PROJECT / "build" / "timeline.json").write_text(
    json.dumps({"total": round(cursor, 3), "scenes": timeline}, indent=2, ensure_ascii=False), encoding="utf-8"
)
print(f"total {cursor:.1f}s")
