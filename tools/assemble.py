#!/usr/bin/env python3
"""
Final FFmpeg Video Assembler
Combines rendered PNG sequence + subtle studio color grade & vignette + burned viral .ass captions + SFX-mixed audio -> output/final.mp4.
Usage: python tools/assemble.py projects/demo-ancient-jar [--fps 30]
"""
import os
import subprocess
import sys
from pathlib import Path


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    fps = os.getenv("VIDEO_FPS", "30")
    if "--fps" in sys.argv:
        fps = sys.argv[sys.argv.index("--fps") + 1]

    frames_dir = proj_dir / "frames"
    if any(frames_dir.glob("frame_*.jpg")):
        frames_pattern = frames_dir / "frame_%06d.jpg"
    else:
        frames_pattern = frames_dir / "frame_%06d.png"
    audio_wav = proj_dir / "build" / "audio_mix.wav"
    if not audio_wav.exists():
        audio_wav = proj_dir / "build" / "voice.wav"
    captions_ass = proj_dir / "build" / "captions.ass"
    out_dir = proj_dir / "output"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = out_dir / "final.mp4"

    ass_escaped = str(captions_ass).replace("\\", "/").replace(":", "\\:")

    vf_filters = [
        "eq=contrast=1.05:saturation=1.10",
        "vignette=PI/6.5",
    ]
    if captions_ass.exists():
        vf_filters.append(f"ass='{ass_escaped}'")
    vf_filters.append("format=yuv420p")
    vf = ",".join(vf_filters)

    cmd = [
        "ffmpeg",
        "-y",
        "-framerate",
        str(fps),
        "-i",
        str(frames_pattern),
    ]
    if audio_wav.exists():
        cmd += ["-i", str(audio_wav)]

    cmd += [
        "-vf",
        vf,
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
    ]
    if audio_wav.exists():
        cmd += ["-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd += ["-movflags", "+faststart", str(out_mp4)]

    print(f"[assemble] Encoding {out_mp4} (audio={audio_wav.name})...")
    subprocess.run(cmd, check=True)
    print(f"[assemble] Done -> {out_mp4}")


if __name__ == "__main__":
    main()
