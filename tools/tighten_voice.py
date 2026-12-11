#!/usr/bin/env python3
"""
Tighten voiceover pacing with FFmpeg: trims long dead silences and adds subtle speedup without clipping words.
Usage: python tools/tighten_voice.py projects/demo-ancient-jar
"""
import json
import subprocess
import sys
from pathlib import Path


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


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    build_dir = proj_dir / "build"
    raw = build_dir / "voice_raw.mp3"
    if not raw.exists():
        raw = build_dir / "voice_raw.wav"
    if not raw.exists():
        raise FileNotFoundError(f"No voice_raw.(mp3|wav) found in {build_dir}")

    out_wav = build_dir / "voice.wav"
    af = (
        "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB:"
        "stop_periods=-1:stop_duration=0.18:stop_threshold=-42dB,"
        "atempo=1.05,loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw), "-af", af, "-ar", "44100", "-ac", "1", str(out_wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    dur = probe_duration(out_wav)
    print(f"[tighten_voice] Tightened audio -> {out_wav} ({dur:.2f}s)")

    # Keep storyboard duration synced if audio is longer/shorter than storyboard
    sb_path = proj_dir / "storyboard.json"
    if sb_path.exists():
        sb = json.loads(sb_path.read_text(encoding="utf-8"))
        old_dur = sb.get("duration") or sb["shots"][-1]["end"]
        if abs(old_dur - dur) > 0.25 and old_dur > 0:
            ratio = dur / old_dur
            for s in sb["shots"]:
                s["start"] = round(s["start"] * ratio, 3)
                s["end"] = round(s["end"] * ratio, 3)
            sb["duration"] = round(dur, 3)
            sb_path.write_text(json.dumps(sb, indent=2), encoding="utf-8")
            print(f"[tighten_voice] Scaled storyboard timing {old_dur:.2f}s -> {dur:.2f}s")


if __name__ == "__main__":
    main()
