# 🕹️ Neon Tetris — Classic Retro Tetris, Cyberpunk Edition

A faithful recreation of the classic retro Tetris experience, wrapped in a full
synthwave / cyberpunk aesthetic — neon glow blocks, a CRT scanline overlay,
glitch effects, and a real-time synthesized soundtrack. All in pure vanilla
HTML, CSS and JavaScript. **No frameworks, no build tools, no assets.**

> ▶ **Play it:** open `index.html` in any modern browser — that's it.

---

## 🎮 Game modes

| Mode | Goal | Ranked by |
| --- | --- | --- |
| **Marathon** | Classic endless survival — gravity rises every 10 lines | Score |
| **Sprint 40** | Clear 40 lines as fast as you can | ⏱️ Time (centiseconds) |
| **Ultra** | Biggest score in a 3:00 countdown | Score |

## ✨ Features

- **Full standard Tetris rules**
  - 10×20 playfield, all 7 tetrominoes, 7-bag randomizer
  - **SRS rotation** with full wall-kick tables (I-piece included)
  - Ghost piece, hold slot, 5-piece next queue
  - DAS auto-repeat movement, soft & hard drops
  - 500 ms lock delay with move resets
- **Modern scoring**
  - T-spin detection (3-corner rule, full & mini)
  - Combos and back-to-back ×1.5 bonuses
  - Perfect-clear bonus
- **Three difficulty presets** with a per-mode **top-10 leaderboard**
  (arcade-style 3-initial name entry, saved in `localStorage`)
- **Game-over stats screen** — time, lines, level, pieces and per-piece counts
- **Cyberpunk theme** — synthwave sun, animated neon grid, CRT scanlines,
  screen shake, glitch effects on Tetris clears, neon HUD panels
- **Procedural audio** — every sound effect and the synthwave rendition of
  *Korobeiniki* (the classic Tetris theme) is generated live with the
  Web Audio API: detuned square-wave lead, octave bassline, four-on-the-floor
  drums. Zero audio files.

## 🕹️ Controls

| Action | Keys |
| --- | --- |
| Move | `←` / `→` |
| Soft drop | `↓` |
| Rotate clockwise | `↑` / `X` |
| Rotate counter-clockwise | `Z` |
| Hard drop | `Space` |
| Hold | `C` / `Shift` |
| Pause | `P` / `Esc` |
| Mute | `M` |
| Select mode (title) | `←` / `→` |
| Start / restart | `Enter` |

## 🚀 Running it

No build step, no dependencies:

```sh
# just open the file…
start index.html        # Windows
open index.html         # macOS

# …or serve the folder
python -m http.server   # then visit http://localhost:8000
```

## 🧱 Tech

- **HTML5 Canvas** for the playfield (with pre-rendered neon-glow block sprites
  and device-pixel-ratio scaling for crisp rendering)
- **Web Audio API** for all sound — oscillators, filtered noise and a
  lookahead music sequencer
- Vanilla **CSS** for the theme (gradients, masks, perspective grid, keyframes)
- State saved in `localStorage` (leaderboards, mute preference, selected mode)

---

*Built with ❤️ and a lot of neon.*
