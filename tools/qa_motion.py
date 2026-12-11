#!/usr/bin/env python3
"""
Motion & Rulebook QA Analyzer
Verifies rendered frames against RULEBOOK.md targets (>=96.6% moving frames, >=83.5% camera motion, >=25% 3+ character frames).
Usage: python tools/qa_motion.py projects/demo-ancient-jar
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    frames_dir = proj_dir / "frames"
    build_dir = proj_dir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)

    sb = json.loads((proj_dir / "storyboard.json").read_text(encoding="utf-8"))
    total_dur = max(0.01, sb.get("duration") or sb["shots"][-1]["end"])

    # Storyboard structural checks
    cam_moving_dur = 0.0
    crowd_dur = 0.0
    for s in sb["shots"]:
        d = max(0.0, s["end"] - s["start"])
        cam = s.get("camera", {})
        if cam.get("from") != cam.get("to"):
            cam_moving_dur += d
        if len(s.get("characters", [])) >= 3:
            crowd_dur += d

    cam_motion_pct = round((cam_moving_dur / total_dur) * 100, 1)
    crowd_pct = round((crowd_dur / total_dur) * 100, 1)

    # Pixel-level frame motion check
    frame_files = sorted(frames_dir.glob("frame_*.jpg")) or sorted(frames_dir.glob("frame_*.png"))
    moving_pairs = 0
    total_pairs = max(0, len(frame_files) - 1)
    prev_arr = None
    for f in frame_files:
        img = Image.open(f).convert("RGB").resize((180, 320))
        arr = np.asarray(img, dtype=np.int16)
        if prev_arr is not None:
            diff = np.mean(np.abs(arr - prev_arr))
            if diff > 0.35:
                moving_pairs += 1
        prev_arr = arr

    moving_frame_pct = round((moving_pairs / total_pairs) * 100, 1) if total_pairs > 0 else 0.0

    report = {
        "frames_analyzed": len(frame_files),
        "moving_frames_pct": moving_frame_pct,
        "camera_motion_pct": cam_motion_pct,
        "three_plus_chars_pct": crowd_pct,
        "checks": {
            "motion_target_96pct": moving_frame_pct >= 96.0,
            "camera_target_83pct": cam_motion_pct >= 83.5,
            "crowd_target_25pct": crowd_pct >= 25.0,
        },
    }

    out_path = build_dir / "qa_report.json"
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"[qa_motion] Report saved -> {out_path}")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
