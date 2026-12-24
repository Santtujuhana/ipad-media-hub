# iPad Media Hub

An Echo Show-style single-page Progressive Web App (PWA) crafted for a **9.7-inch iPad Pro running iPadOS 16** (`1024×768` CSS landscape viewport).

## Features

- **OLED Dark Mode UI**: Deep `#0b0d12` background, subtle ambient glows, crisp system typography, and zero scrolling so everything fits on one landscape screen.
- **Left Status Panel**:
  - **Live 24-hour Clock**: `Europe/Helsinki` timezone with bilingual Finnish and English dates.
  - **Live Weather Widget**: Current temperature (`°C`), condition icon, daily High/Low, feels-like, and wind speed for **Laukaa, Finland** (`62.4167, 25.9500`) via the free [Open-Meteo API](https://open-meteo.com/) (no API key required). Cached in `localStorage` for instant load and offline resilience; auto-refreshes every 15 minutes.
  - **Countdown Timer & Desk Focus Mode**: Quick `5m`, `10m`, `15m`, and `30m` presets with `Start`/`Pause`/`Reset`, progress bar, visual completion pulse, and gentle Web Audio chime. Toggle **Focus Mode** in the header to switch into a Pomodoro cycle (`25m Focus` / `5m Break`).
- **Voice Assistant Bar & Optional AI Brain**:
  - **Tap to Speak** microphone button using `webkitSpeechRecognition` / `SpeechRecognition` and `window.speechSynthesis`, with an **EN / FI** (`en-US` / `fi-FI`) language toggle pill and live heard/reply banner.
  - **Built-in Commands (no API key needed)**: Open apps (`Netflix`, `YouTube`, `Spotify`, `Yle Areena`, `Katsomo`, `Disney+`), control the timer (`Set a timer for [X] minutes` / `Aseta ajastin [X] minuuttia`, `Pause`/`Start`/`Reset`), switch UI modes (`Night mode` / `Dim screen` / `Bright mode`), toggle `Focus mode`, and control radio stations.
  - **Optional AI Settings Modal**: Save a Google Gemini or OpenAI API key locally in `localStorage` for short 1–2 sentence spoken answers to any other question, plus a text command tester.
- **2×3 Media Launcher Grid**:
  - **Netflix** (`nflx://` → `https://netflix.com`)
  - **YouTube** (`youtube://` → `https://youtube.com`)
  - **Spotify** (`spotify://` → `https://spotify.com`)
  - **Yle Areena** (`yleareena://` → `https://yle.fi`)
  - **MTV Katsomo** (`mtvkatsomo://` → `https://mtv.fi`)
  - **Disney+** (`disneyplus://` → `https://disneyplus.com`)
  - **Smart iOS App Fallback**: Tries the native app URL scheme first; if the browser stays visible after `1.5s`, automatically falls back to opening the web URL.
- **Quick Radio Strip**:
  - One-tap web audio streams (with web-player fallbacks) for **Yle Radio Suomi**, **Radio Rock**, and **SuomiPop**, plus a dedicated Stop button.
- **iPadOS 16 PWA Ready**: Includes `apple-mobile-web-app-capable`, `black-translucent` status bar, viewport lock, opaque `180×180` PNG `apple-touch-icon`, `manifest.json`, and offline app-shell caching service worker (`sw.js`). Uses standard ES2020 JavaScript and CSS Grid/Flexbox compatible with iPadOS 16 Safari.

## Project Structure

```text
ipad-media-hub/
├── index.html
├── styles.css
├── app.js
├── manifest.json
├── sw.js
├── icons/
│   ├── apple-touch-icon.png   (180×180 opaque PNG)
│   ├── icon-192.png           (192×192 PNG)
│   ├── icon-512.png           (512×512 PNG)
│   └── icon.svg
└── .github/
    └── workflows/
        └── pages.yml          (GitHub Pages auto-deploy)
```

## Deploy to GitHub Pages

1. Push this repository to GitHub with `main` as the default branch.
2. In the repository settings, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The included `.github/workflows/pages.yml` workflow will publish the site automatically over HTTPS.

## Install on iPad Pro (iPadOS 16)

1. Open your published GitHub Pages HTTPS URL in **Safari** on the iPad.
2. Rotate the iPad to **landscape**.
3. Tap the **Share** button and choose **Add to Home Screen**.
4. Keep the name **Media Hub** and tap **Add**.
5. Launch **Media Hub** from your Home Screen for a full-screen, address-bar-free experience.

## Local Preview

This is a static site with zero build dependencies. You can serve the folder with any static HTTP server (for example, `python3 -m http.server 8765`, `npx serve .`, or VS Code Live Server) and open `http://localhost:8765/` in a browser resized to `1024×768`.
