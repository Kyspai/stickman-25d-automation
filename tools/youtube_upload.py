#!/usr/bin/env python3
"""
YouTube Shorts Automated Uploader (OAuth2 Refresh Token via .env / GitHub Secrets).
Never stores credentials in git — reads YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN from env.
Usage: python tools/youtube_upload.py projects/demo-ancient-jar [--privacy private|unlisted|public]
"""
import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


def build_youtube_client():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    client_id = os.getenv("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.getenv("YOUTUBE_CLIENT_SECRET", "").strip()
    refresh_token = os.getenv("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not (client_id and client_secret and refresh_token):
        raise RuntimeError(
            "Missing YouTube OAuth2 env vars: YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN"
        )

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=["https://www.googleapis.com/auth/youtube.upload"],
    )
    creds.refresh(Request())
    return build("youtube", "v3", credentials=creds)


def main():
    from googleapiclient.http import MediaFileUpload

    proj_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/demo-ancient-jar").resolve()
    video_path = proj_dir / "output" / "final.mp4"
    if not video_path.exists():
        raise FileNotFoundError(f"Missing rendered video: {video_path}")

    sb_path = proj_dir / "storyboard.json"
    sb = json.loads(sb_path.read_text(encoding="utf-8")) if sb_path.exists() else {}
    meta = sb.get("youtube", {})

    title = meta.get("title") or f"{sb.get('title', proj_dir.name)} #shorts"
    description = meta.get("description") or "Generated with Stickman 2.5D Automation.\n\n#shorts #animation"
    tags = meta.get("tags") or ["shorts", "animation", "stickman", "storytime"]
    privacy = os.getenv("YOUTUBE_PRIVACY_STATUS", "private")
    if "--privacy" in sys.argv:
        privacy = sys.argv[sys.argv.index("--privacy") + 1]
    category_id = os.getenv("YOUTUBE_CATEGORY_ID", "24")

    youtube = build_youtube_client()
    body = {
        "snippet": {
            "title": title[:100],
            "description": description,
            "tags": tags,
            "categoryId": str(category_id),
        },
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }

    media = MediaFileUpload(str(video_path), mimetype="video/mp4", resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    print(f"[youtube_upload] Uploading {video_path.name} ({privacy})...")
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"  Upload progress: {int(status.progress() * 100)}%")

    video_id = response.get("id")
    print(f"[youtube_upload] Uploaded successfully! https://youtube.com/shorts/{video_id}")


if __name__ == "__main__":
    main()
