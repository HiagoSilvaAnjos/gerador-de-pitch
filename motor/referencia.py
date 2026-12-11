"""Extrai quadros e a fala de um vídeo: um exemplo de estilo ou uma gravação do sistema.

Uso: python motor/referencia.py <video> <pasta-de-saida> [--sem-fala]
Gera folha.jpg (visão geral), quadros/ (imagens em tamanho maior) e fala.txt.
"""

import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
if len(sys.argv) < 3:
    sys.exit("uso: python motor/referencia.py <video> <pasta-de-saida> [--sem-fala]")
video = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
(out / "quadros").mkdir(parents=True, exist_ok=True)
FRAMES = 24

info = json.loads(
    subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", str(video)],
        capture_output=True, text=True, check=True,
    ).stdout
)
duration = float(info["format"]["duration"])
rate = FRAMES / duration
ffmpeg = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(video)]
subprocess.run(ffmpeg + ["-vf", f"fps={rate},scale=1280:-2", "-frames:v", str(FRAMES), str(out / "quadros" / "%02d.jpg")], check=True)
subprocess.run(ffmpeg + ["-vf", f"fps={rate},scale=480:-2,tile=4x6:padding=6:color=red", "-frames:v", "1", "-update", "1", str(out / "folha.jpg")], check=True)
print(f"duração {duration:.0f}s, um quadro a cada {duration / FRAMES:.1f}s em {out / 'folha.jpg'}")

has_audio = any(stream["codec_type"] == "audio" for stream in info["streams"])
if "--sem-fala" in sys.argv or not has_audio:
    sys.exit(0)

import soundfile as sf
from faster_whisper import WhisperModel

wav = out / "audio.wav"
subprocess.run(ffmpeg + ["-vn", "-ac", "1", "-ar", "16000", str(wav)], check=True)
samples, _ = sf.read(wav, dtype="float32")
model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(REPO / "models" / "whisper"))
segments, _ = model.transcribe(samples)
lines = [f"[{segment.start:6.1f}] {segment.text.strip()}" for segment in segments]
(out / "fala.txt").write_text("\n".join(lines), encoding="utf-8")
wav.unlink()
print(f"fala em {out / 'fala.txt'}")
