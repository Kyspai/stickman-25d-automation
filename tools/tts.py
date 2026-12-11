#!/usr/bin/env python3
"""
Google-First Multi-Provider TTS Generator.
Default provider: Google Gemini TTS (gemini) with automatic fallback to free Google TTS (gtts)
when GEMINI_API_KEY is not set. Also supports gtts, edge, and elevenlabs.
Usage: python tools/tts.py projects/demo-ancient-jar
"""
import asyncio
import os
import sys
import wave
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


def run_gemini_tts(text: str, out_wav: Path):
    from google import genai
    from google.genai import types

    api_key = os.getenv("GEMINI_API_KEY", "").strip() or os.getenv("GOOGLE_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set")

    model = os.getenv("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts").strip()
    voice = os.getenv("GEMINI_TTS_VOICE", "Sadaltager").strip()
    style_prompt = os.getenv(
        "GEMINI_TTS_STYLE",
        "Doğal, akıcı, enerjik ve merak uyandıran bir Türkçe YouTube Shorts hikaye anlatıcısı gibi, gerçek insan tonlamasıyla oku:",
    ).strip()

    print(f"[tts] Using Google Gemini TTS model={model}, voice={voice}, chars={len(text)}")
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta"))
    resp = client.models.generate_content(
        model=model,
        contents=f"{style_prompt}\n\n{text}",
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
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm)


def run_gtts(text: str, out_mp3: Path):
    from gtts import gTTS

    lang = os.getenv("GTTS_LANG", "tr").strip()
    tld = os.getenv("GTTS_TLD", "com.tr").strip()
    print(f"[tts] Using Google TTS (gTTS, free) lang={lang}, tld={tld}, chars={len(text)}")
    tts = gTTS(text=text, lang=lang, tld=tld, slow=False)
    tts.save(str(out_mp3))


async def run_edge_tts(text: str, out_mp3: Path):
    import edge_tts

    voice = os.getenv("EDGE_TTS_VOICE", "en-US-AndrewNeural")
    print(f"[tts] Using Edge-TTS voice={voice}, chars={len(text)}")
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


def main():
    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    script_path = proj_dir / "script.txt"
    if not script_path.exists():
        raise FileNotFoundError(f"Missing {script_path}")

    text = " ".join(script_path.read_text(encoding="utf-8").split())
    build_dir = proj_dir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)

    # Clear stale raw audio files so tighten_voice picks the fresh one
    for stale in ("voice_raw.mp3", "voice_raw.wav"):
        p = build_dir / stale
        if p.exists():
            p.unlink()

    provider = os.getenv("TTS_PROVIDER", "gemini").strip().lower()
    if provider == "gemini":
        out = build_dir / "voice_raw.wav"
        try:
            run_gemini_tts(text, out)
        except Exception as exc:
            print(f"[tts] Gemini TTS unavailable ({exc}); falling back to free Google TTS (gTTS).")
            out = build_dir / "voice_raw.mp3"
            run_gtts(text, out)
    elif provider == "gtts":
        out = build_dir / "voice_raw.mp3"
        run_gtts(text, out)
    elif provider == "elevenlabs":
        out = build_dir / "voice_raw.mp3"
        run_elevenlabs_tts(text, out)
    elif provider == "edge":
        out = build_dir / "voice_raw.mp3"
        asyncio.run(run_edge_tts(text, out))
    else:
        raise ValueError(f"Unknown TTS_PROVIDER={provider}")

    print(f"[tts] Saved -> {out}")


if __name__ == "__main__":
    main()
