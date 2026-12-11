#!/usr/bin/env python3
"""
Procedural SFX Mixer (Zero external royalty risk)
Places whooshes on shot transitions, pops on actions, thuds on impacts, and chimes on reveals
under the tightened narration -> build/audio_mix.wav.
Usage: python tools/sfx_mixer.py projects/demo-ancient-jar
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100


def synth_whoosh(dur=0.28):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, n)
    # Simple moving-average band shaping + bell envelope
    kernel = np.ones(18) / 18.0
    smooth = np.convolve(noise, kernel, mode="same")
    env = np.sin(np.pi * t / dur) ** 1.6
    sweep = np.sin(2 * np.pi * (180 + 520 * (t / dur)) * t) * 0.18
    return (smooth * 0.55 + sweep) * env * 0.35


def synth_pop(dur=0.12):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 280 * np.exp(t * 14)
    env = np.exp(-t * 28)
    return np.sin(2 * np.pi * freq * t) * env * 0.32


def synth_thud(dur=0.35):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 140 * np.exp(-t * 9) + 38
    env = np.exp(-t * 10)
    return np.sin(2 * np.pi * freq * t) * env * 0.55


def synth_chime(dur=0.55):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    env = np.exp(-t * 6.5)
    sig = (
        np.sin(2 * np.pi * 880 * t) * 0.45
        + np.sin(2 * np.pi * 1318.5 * t) * 0.35
        + np.sin(2 * np.pi * 1760 * t) * 0.20
    )
    return sig * env * 0.30


def load_wav_mono(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
        arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        if wf.getnchannels() == 2:
            arr = arr.reshape(-1, 2).mean(axis=1)
        return arr


def save_wav_mono(path: Path, data: np.ndarray):
    clipped = np.clip(data, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def overlay(track: np.ndarray, sfx: np.ndarray, start_sec: float, gain: float = 0.55):
    idx = int(max(0.0, start_sec) * SR)
    end = min(len(track), idx + len(sfx))
    if idx < len(track) and end > idx:
        track[idx:end] += sfx[: end - idx] * gain


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    build_dir = proj_dir / "build"
    voice_wav = build_dir / "voice.wav"
    if not voice_wav.exists():
        raise FileNotFoundError(f"Missing {voice_wav}")

    voice = load_wav_mono(voice_wav)
    mix = voice.copy()

    sb = json.loads((proj_dir / "storyboard.json").read_text(encoding="utf-8"))
    sfx_count = 0

    for i, shot in enumerate(sb.get("shots", [])):
        t_start = float(shot.get("start", 0.0))
        if i > 0:
            overlay(mix, synth_whoosh(), max(0.0, t_start - 0.10), gain=0.45)
            sfx_count += 1
        # Mid-shot pop for reaction beat
        mid = t_start + (float(shot.get("end", t_start + 1.0)) - t_start) * 0.45
        overlay(mix, synth_pop(), mid, gain=0.35)
        sfx_count += 1

        # Explicit SFX cue in shot if specified
        cue = shot.get("sfx")
        if cue == "thud":
            overlay(mix, synth_thud(), t_start + 0.12, gain=0.65)
            sfx_count += 1
        elif cue == "chime":
            overlay(mix, synth_chime(), t_start + 0.15, gain=0.55)
            sfx_count += 1

    out_wav = build_dir / "audio_mix.wav"
    save_wav_mono(out_wav, mix)
    print(f"[sfx_mixer] Mixed {sfx_count} SFX cues -> {out_wav}")


if __name__ == "__main__":
    main()
