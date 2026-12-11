@echo off
setlocal enabledelayedexpansion

set PROJECT=%1
if "%PROJECT%"=="" set PROJECT=demo-ancient-jar
set PROJ_DIR=projects/%PROJECT%

echo ==================================================
echo  Stickman 2.5D Automation (Blender-Free Pipeline)
echo  Project: %PROJ_DIR%
echo ==================================================

echo [1/7] Generating Voiceover (TTS)...
python tools/tts.py %PROJ_DIR%
if errorlevel 1 goto :err

echo [2/7] Tightening Voiceover Pacing (FFmpeg)...
python tools/tighten_voice.py %PROJ_DIR%
if errorlevel 1 goto :err

echo [3/7] Extracting Word Timestamps (Whisper)...
python tools/timing.py %PROJ_DIR%
if errorlevel 1 goto :err

echo [4/7] Generating Viral Captions (.ass)...
python tools/captions.py %PROJ_DIR%
if errorlevel 1 goto :err

echo [5/7] Building Pre-Render Contact Sheet...
node engine/render/contact-sheet.mjs %PROJ_DIR%
if errorlevel 1 goto :err

echo [6/7] Rendering 2.5D Frames (Three.js + Playwright)...
node engine/render/render-frames.mjs %PROJ_DIR%
if errorlevel 1 goto :err

echo [7/8] Mixing SFX & Running Motion QA...
python tools/sfx_mixer.py %PROJ_DIR%
python tools/qa_motion.py %PROJ_DIR%
if errorlevel 1 goto :err

echo [8/8] Final FFmpeg Assembly...
python tools/assemble.py %PROJ_DIR%
if errorlevel 1 goto :err

echo ==================================================
echo  DONE! Output: %PROJ_DIR%/output/final.mp4
echo ==================================================
exit /b 0

:err
echo [ERROR] Pipeline failed! Check logs above.
exit /b 1
