#!/usr/bin/env python3
"""
Multi-provider TTS generator (edge [free default] | elevenlabs | gemini).
Usage: python tools/tts.py projects/demo-ancient-jar
"""
import asyncio
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


async def run_edge_tts(text: str, out_mp3: Path):
    import edge_tts

    voice = os.getenv("EDGE_TTS_VOICE", "en-US-AndrewNeural")
    print(f"[tts] Using Edge-TTS (free) voice={voice}, chars={len(text)}")
    communicate = edge_tts.Communicate(text, voice=voice, rate="+8%")
    await communicate.save(str(out_mp3))


def run_elevenlabs_tts(text: str, out_mp3: Path):
    import requests

    api_key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is missing in .env")
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB").strip()
    print(f"[tts] ElevenLabs estimated cost: ~{len(text)} characters (1 take)")
    resp = requests.post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
        headers={"xi-api-key": api_key, "Content-Type": "application/json"},
        json={"text": text, "model_id": "eleven_turbo_v2_5"},
        timeout=60,
    )
    resp.raise_for_status()
    out_mp3.write_bytes(resp.content)


def run_gemini_tts(text: str, out_wav: Path):
    from google import genai
    from google.genai import types

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is missing in .env")
    voice = os.getenv("GEMINI_TTS_VOICE", "Puck").strip()
    print(f"[tts] Using Gemini TTS voice={voice}, chars={len(text)}")
    client = genai.Client(api_key=api_key)
    resp = client.models.generate_content(
        model="gemini-2.5-flash-preview-tts",
        contents=text,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)
                )
            ),
        ),
    )
    pcm = resp.candidates[0].content.parts[0].inline_data.data
    import wave

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm)


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    script_path = proj_dir / "script.txt"
    if not script_path.exists():
        raise FileNotFoundError(f"Missing {script_path}")

    text = " ".join(script_path.read_text(encoding="utf-8").split())
    build_dir = proj_dir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)

    provider = os.getenv("TTS_PROVIDER", "edge").strip().lower()
    if provider == "elevenlabs":
        out = build_dir / "voice_raw.mp3"
        run_elevenlabs_tts(text, out)
    elif provider == "gemini":
        out = build_dir / "voice_raw.wav"
        run_gemini_tts(text, out)
    else:
        out = build_dir / "voice_raw.mp3"
        asyncio.run(run_edge_tts(text, out))

    print(f"[tts] Saved -> {out}")


if __name__ == "__main__":
    main()
