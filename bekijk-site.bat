@echo off
title ParfumPicker - de site bekijken
cd /d "%~dp0"
python --version >nul 2>&1
if errorlevel 1 (
  echo Python is niet gevonden. Installeer Python en probeer het opnieuw.
  pause
  exit /b 1
)
echo De site wordt gebouwd, een ogenblik...
python build.py >nul
if errorlevel 1 (
  echo Het bouwen is mislukt.
  pause
  exit /b 1
)
echo Klaar. De site opent in je browser. Laat dit venster open zolang je kijkt.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:4181/'"
python -m http.server 4181 --bind 127.0.0.1 --directory dist
