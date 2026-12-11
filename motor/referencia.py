"""Assiste a um vídeo: um exemplo de estilo (link do YouTube ou arquivo) ou uma gravação do sistema.

Uso: python motor/referencia.py <link ou arquivo> <pasta-de-saida> [--sem-fala]
Gera folha-1.jpg, folha-2.jpg... (visão geral), quadros/ (imagens maiores) e fala.txt.
Um link é baixado só para a análise e apagado em seguida.
"""

import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def download(url, folder):
    """Baixa o vídeo em resolução baixa e devolve o arquivo."""
    if importlib.util.find_spec("yt_dlp"):
        tool = [sys.executable, "-m", "yt_dlp"]
    elif shutil.which("yt-dlp"):
        tool = ["yt-dlp"]
    else:
        sys.exit("falta o yt-dlp: rode pip install -r requirements.txt")
    result = subprocess.run(
        tool
        + [
            "--quiet", "--no-warnings", "--no-playlist", "--encoding", "utf-8",
            # O YouTube exige um interpretador de JavaScript; o Node já é requisito deste projeto.
            "--js-runtimes", "node",
            "--match-filter", "duration < 1200",
            "-f", "bv*[height<=720]+ba/b[height<=720]/b",
            "--merge-output-format", "mp4",
            "--print", "after_move:título: %(title)s", "--no-simulate",
            "-o", str(folder / "video.%(ext)s"),
            url,
        ]
    )
    files = [file for file in folder.glob("video.*") if file.suffix != ".part"]
    if result.returncode != 0 or not files:
        sys.exit("não consegui baixar (vídeo privado, bloqueado ou com mais de 20 minutos). Peça o arquivo à pessoa.")
    return files[0]


def analyze(video, out, with_speech):
    info = json.loads(
        subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", str(video)],
            capture_output=True, text=True, check=True,
        ).stdout
    )
    duration = float(info["format"]["duration"])
    count = 24 if duration <= 75 else 48
    frames = out / "quadros"
    frames.mkdir(parents=True, exist_ok=True)
    for old in [*frames.glob("*.jpg"), *out.glob("folha-*.jpg")]:
        old.unlink()
    ffmpeg = ["ffmpeg", "-y", "-loglevel", "error"]
    subprocess.run(ffmpeg + ["-i", str(video), "-vf", f"fps={count / duration},scale=1280:-2", "-frames:v", str(count), str(frames / "%02d.jpg")], check=True)
    subprocess.run(ffmpeg + ["-framerate", "1", "-i", str(frames / "%02d.jpg"), "-vf", "scale=480:-2,tile=4x6:padding=6:color=red", str(out / "folha-%d.jpg")], check=True)
    print(f"duração {duration:.0f}s, um quadro a cada {duration / count:.1f}s; veja {out / 'folha-1.jpg'}")

    if not with_speech or not any(stream["codec_type"] == "audio" for stream in info["streams"]):
        return

    import soundfile as sf
    from faster_whisper import WhisperModel

    wav = out / "audio.wav"
    subprocess.run(ffmpeg + ["-i", str(video), "-vn", "-ac", "1", "-ar", "16000", str(wav)], check=True)
    samples, _ = sf.read(wav, dtype="float32")
    wav.unlink()
    model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(REPO / "models" / "whisper"))
    segments, _ = model.transcribe(samples)
    lines = [f"[{segment.start:6.1f}] {segment.text.strip()}" for segment in segments]
    (out / "fala.txt").write_text("\n".join(lines), encoding="utf-8")
    print(f"fala em {out / 'fala.txt'}")


if len(sys.argv) < 3:
    sys.exit("uso: python motor/referencia.py <link ou arquivo> <pasta-de-saida> [--sem-fala]")
sys.stdout.reconfigure(encoding="utf-8")
source = sys.argv[1]
output = Path(sys.argv[2]).resolve()
output.mkdir(parents=True, exist_ok=True)
speech = "--sem-fala" not in sys.argv

if source.startswith(("http://", "https://")):
    with tempfile.TemporaryDirectory() as temporary:
        analyze(download(source, Path(temporary)), output, speech)
else:
    analyze(Path(source).resolve(), output, speech)
