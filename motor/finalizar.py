"""Junta build/imagem.mp4 com build/audio.wav, no volume padrão de vídeo para web (-16 LUFS).

Uso: python motor/finalizar.py <pasta-do-projeto>
"""

import json
import subprocess
import sys
from pathlib import Path

PROJECT = Path(sys.argv[1]).resolve()
VIDEO = PROJECT / "build" / "imagem.mp4"
AUDIO = PROJECT / "build" / "audio.wav"
config = json.loads((PROJECT / "video.json").read_text(encoding="utf-8"))
OUT = PROJECT / f"{config.get('arquivo', 'video')}.mp4"
TARGET = "loudnorm=I=-16:TP=-1.5:LRA=11"

# Primeira passada: mede o áudio, para a correção ser feita sem variar o volume ao longo do vídeo.
report = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", str(AUDIO), "-af", f"{TARGET}:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
).stderr
measured = json.loads(report[report.rindex("{") : report.rindex("}") + 1])
correction = (
    f"{TARGET}:linear=true"
    f":measured_I={measured['input_i']}:measured_TP={measured['input_tp']}"
    f":measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}"
    f":offset={measured['target_offset']}"
)

subprocess.run(
    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(VIDEO), "-i", str(AUDIO), "-map", "0:v", "-map", "1:a",
     "-c:v", "copy", "-af", correction, "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", "-shortest", str(OUT)],
    check=True,
)
print(f"ok: {OUT} ({OUT.stat().st_size / 1e6:.1f} MB)")
