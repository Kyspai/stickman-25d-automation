#!/usr/bin/env python3
"""
Generate bold 1-2 word viral .ass captions from build/words.json.
Usage: python tools/captions.py projects/demo-ancient-jar
"""
import json
import sys
from pathlib import Path


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = int(round((sec - int(sec)) * 100))
    if cs == 100:
        s += 1
        cs = 0
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def escape_ass(text: str) -> str:
    return text.replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")


def tr_upper(text: str) -> str:
    return text.replace("i", "İ").replace("ı", "I").upper()


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    build_dir = proj_dir / "build"
    words_path = build_dir / "words.json"
    if not words_path.exists():
        raise FileNotFoundError(f"Missing {words_path} (run timing.py first)")

    words = json.loads(words_path.read_text(encoding="utf-8"))

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Viral,Arial Black,92,&H00FFFFFF,&H0000FFFF,&H00111111,&H80000000,-1,0,0,0,100,100,0,0,1,9,4,2,60,60,310,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    events = []
    # Group into punchy 2-word chunks (Rule #20)
    i = 0
    while i < len(words):
        chunk = words[i : i + 2]
        if len(chunk) == 2 and len(chunk[0]["word"]) > 9:
            chunk = words[i : i + 1]
        i += len(chunk)

        for active_idx, active_w in enumerate(chunk):
            start_t = active_w["start"]
            end_t = active_w["end"]
            if active_idx + 1 < len(chunk):
                end_t = max(end_t, chunk[active_idx + 1]["start"])
            parts = []
            for j, w in enumerate(chunk):
                txt = escape_ass(tr_upper(w["word"]))
                if j == active_idx:
                    parts.append(r"{\c&H0000EAFF&\fscx112\fscy112}" + txt + r"{\c&H00FFFFFF&\fscx100\fscy100}")
                else:
                    parts.append(txt)
            line = r"{\t(0,70,\fscx105\fscy105)\t(70,150,\fscx100\fscy100)}" + " ".join(parts)
            events.append(
                f"Dialogue: 0,{fmt_ass_time(start_t)},{fmt_ass_time(end_t)},Viral,,0,0,0,,{line}"
            )

    out_ass = build_dir / "captions.ass"
    out_ass.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    print(f"[captions] Generated {len(events)} caption cues -> {out_ass}")


if __name__ == "__main__":
    main()
