@echo off
title ParfumPicker - prototypes bekijken
cd /d "%~dp0"

python --version >nul 2>&1
if errorlevel 1 (
    echo Python is niet gevonden. Installeer Python en probeer het opnieuw.
    pause
    exit /b 1
)

echo.
echo  De ontwerpen van ronde 3 openen zo in je browser.
echo  Laat dit venster open zolang je kijkt. Sluit het om te stoppen.
echo.

start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:4180/prototypes/ronde3.html'"
python -m http.server 4180 --bind 127.0.0.1
