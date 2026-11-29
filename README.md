# Spicetify Vinyl Player

An Apple Music / MD Vinyl-style full-screen turntable screen right inside Spotify.

![Vinyl Player Preview](preview.png)

## Features
- **Album Sleeve & Vinyl LP**: Square album cover jacket on the left with a spinning vinyl record sliding out to the right, complete with concentric micro-grooves, specular light sheen, and album art center label.
- **Mechanical Tonearm**: Smoothly lowers onto the vinyl grooves when playing and lifts away when paused.
- **Dynamic Ambient Backdrop**: Blurred, saturated background glow synced to the current track's album art.
- **Frosted Glass Control Pill**: Floating glass pill with track title, artist, live interpolated seek bar, and playback controls.
- **Keyboard Shortcuts**:
  - `Ctrl + Shift + V` (`Cmd + Shift + V` on macOS) — Open / Close Vinyl Player anywhere in Spotify
  - `Space` — Play / Pause
  - `Left Arrow` / `Right Arrow` — Previous / Next track
  - `Escape` — Close Vinyl Player overlay
  - `F` or Double-click background — Toggle fullscreen

## Installation

### Via Spicetify Marketplace (Recommended)
1. Open the **Marketplace** tab in Spotify.
2. Search for **Vinyl Player**.
3. Click **Install** and reload Spotify.

### Manual Installation
1. Download [`vinylPlayer.js`](vinylPlayer.js) and place it in your Spicetify `Extensions` folder:
   - **Linux / macOS**: `~/.config/spicetify/Extensions/`
   - **Windows**: `%appdata%\spicetify\Extensions\`
2. Enable it via terminal:
   ```bash
   spicetify config extensions vinylPlayer.js
   spicetify apply
   ```
3. Click the **Vinyl** disc icon in Spotify's bottom-right playbar (next to Queue/Fullscreen) or press **`Ctrl + Shift + V`**!
