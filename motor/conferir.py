"""Transcreve a narração gerada, para conferir a pronúncia.

Uso: python motor/conferir.py <pasta-do-projeto>
"""

import json
import sys
from pathlib import Path

import soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

REPO = Path(__file__).resolve().parent.parent
PROJECT = Path(sys.argv[1]).resolve()
script = json.loads((PROJECT / "video.json").read_text(encoding="utf-8"))
model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(REPO / "models" / "whisper"))

for scene in script["cenas"]:
    voice, rate = sf.read(PROJECT / "build" / "voz" / f"{scene['id']}.wav", dtype="float32")
    # O modelo espera 16 kHz.
    segments, _ = model.transcribe(resample_poly(voice, 16000, rate).astype("float32"))
    heard = " ".join(segment.text.strip() for segment in segments)
    print(f"[{scene['id']}]\n  roteiro: {scene['narracao']}\n  ouvido:  {heard}", flush=True)
