#!/usr/bin/env python3
"""
Extract exact word-level timestamps using faster-whisper -> build/words.json.
Falls back to proportional alignment if faster-whisper is not installed.
Usage: python tools/timing.py projects/demo-ancient-jar
"""
import json
import os
import subprocess
import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


def probe_duration(media_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        text=True,
    ).strip()
    return float(out)


def fallback_align(script_text: str, duration: float):
    raw_words = [w for w in script_text.split() if w.strip()]
    if not raw_words:
        return []
    weights = [max(2, len(w)) for w in raw_words]
    total_w = sum(weights)
    cursor = 0.0
    result = []
    for word, wt in zip(raw_words, weights):
        seg = (wt / total_w) * duration
        result.append({"word": word, "start": round(cursor, 3), "end": round(cursor + seg, 3)})
        cursor += seg
    return result


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    build_dir = proj_dir / "build"
    voice_wav = build_dir / "voice.wav"
    if not voice_wav.exists():
        raise FileNotFoundError(f"Missing {voice_wav} (run tts.py & tighten_voice.py first)")

    words = []
    try:
        import numpy as np
        from faster_whisper import WhisperModel

        model_size = os.getenv("WHISPER_MODEL", "base")
        print(f"[timing] Running faster-whisper ({model_size}) on {voice_wav.name}...")
        # Decode directly to 16kHz mono float32 PCM via FFmpeg (avoids PyAV version mismatches)
        raw_pcm = subprocess.check_output(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(voice_wav),
                "-ar",
                "16000",
                "-ac",
                "1",
                "-f",
                "f32le",
                "-",
            ]
        )
        audio_np = np.frombuffer(raw_pcm, dtype=np.float32)
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
        segments, _ = model.transcribe(audio_np, word_timestamps=True)
        for seg in segments:
            for w in seg.words or []:
                token = w.word.strip()
                if token:
                    words.append(
                        {"word": token, "start": round(float(w.start), 3), "end": round(float(w.end), 3)}
                    )
    except Exception as exc:
        print(f"[timing] faster-whisper unavailable ({exc}); using proportional script alignment fallback.")
        script_text = (proj_dir / "script.txt").read_text(encoding="utf-8")
        words = fallback_align(script_text, probe_duration(voice_wav))

    out_json = build_dir / "words.json"
    out_json.write_text(json.dumps(words, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[timing] Extracted {len(words)} words -> {out_json}")


if __name__ == "__main__":
    main()
