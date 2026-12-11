#!/usr/bin/env python3
"""Scaffold a new 2.5D stickman video project."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) < 2:
        print("Usage: python tools/new_project.py <project-slug>")
        sys.exit(1)

    slug = sys.argv[1].strip().lower().replace(" ", "-")
    proj_dir = ROOT / "projects" / slug
    if proj_dir.exists():
        print(f"[new_project] Already exists: {proj_dir}")
        sys.exit(1)

    proj_dir.mkdir(parents=True, exist_ok=True)
    (proj_dir / "script.txt").write_text(
        "This ordinary jar sat in a dusty museum corner for fifty years. "
        "Everyone thought it was worthless clay. "
        "Until one clumsy intern tripped and uncovered a secret worth ten million dollars.",
        encoding="utf-8",
    )

    storyboard = {
        "title": slug,
        "duration": 10.0,
        "shots": [
            {
                "id": "shot_1",
                "start": 0.0,
                "end": 5.0,
                "set": "museum",
                "camera": {
                    "from": [-1.8, 2.5, 9.2],
                    "to": [0.4, 2.3, 6.8],
                    "lookFrom": [0, 1.8, 0],
                    "lookTo": [0, 1.8, 0],
                },
                "props": [{"type": "ancient_jar", "position": [0, 0, -0.5], "scale": 1.1}],
                "characters": [
                    {
                        "name": "narrator",
                        "archetype": "narrator",
                        "position": [-2.2, 0, 1.2],
                        "pose": "pointing",
                        "expressions": ["neutral", "smug", "shock"],
                        "speaking": True,
                    }
                ],
            },
            {
                "id": "shot_2",
                "start": 5.0,
                "end": 10.0,
                "set": "vault",
                "camera": {
                    "from": [1.5, 2.8, 8.6],
                    "to": [-0.5, 2.2, 6.4],
                    "lookFrom": [0, 1.7, 0],
                    "lookTo": [0, 1.8, 0],
                },
                "props": [{"type": "gold_coins", "position": [0, 0.3, -0.2], "scale": 1.25}],
                "characters": [
                    {
                        "name": "narrator",
                        "archetype": "narrator",
                        "position": [-2.0, 0, 1.0],
                        "pose": "celebrate",
                        "expressions": ["shock", "grin", "laugh"],
                        "speaking": True,
                    },
                    {
                        "name": "tycoon",
                        "archetype": "tycoon",
                        "position": [2.0, 0, 1.0],
                        "pose": "shrug",
                        "expressions": ["shock", "worried"],
                        "facing": -1,
                    },
                    {
                        "name": "guard",
                        "archetype": "guard",
                        "position": [0.0, 0, -2.0],
                        "pose": "facepalm",
                        "expressions": ["worried", "angry"],
                    },
                ],
            },
        ],
    }
    (proj_dir / "storyboard.json").write_text(json.dumps(storyboard, indent=2), encoding="utf-8")
    print(f"[new_project] Created {proj_dir}")


if __name__ == "__main__":
    main()
