# GEODE PLANIMETER (G0830)

A 2D Stealth + Puzzle + Strategy browser game built with **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript** (zero frameworks or external dependencies).

## Game Overview

Explore a glowing subterranean quartz cavern, activate ancient **Quartz-Facet Planimeter** arrays via **Boundary Wheels**, trace closed loops around territory cells using flood-fill area capture, balance crystal energy between **two competing output chutes** (Blue & Purple), and evade pulsing **Resonant Crystal Shards**.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / `Arrow Keys` | Move explorer across the safe rim & grid |
| `SPACE` | Activate / arm Boundary Tracing near a Boundary Wheel or captured cell |
| `X` / `Backspace` | Cancel active trace and return to safe boundary |
| `Q` / `E` | Shift energy flow toward Left (Blue) or Right (Purple) chute |
| `M` | Toggle audio mute |
| `H` | Open quick How To Play guide |
| `ESC` | Pause / Resume / Close modal |

## Running Locally

1. Open the `geode-planimeter` folder in VS Code or your terminal.
2. Start any static local HTTP server (required for ES modules):
   - **Python 3:**
     ```bash
     python -m http.server 8080
     ```
   - **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
3. Open Chrome and navigate to `http://localhost:8080`.

## Project Structure

```
geode-planimeter/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── player.js
│   ├── grid.js
│   ├── territory.js
│   ├── hazards.js
│   ├── resources.js
│   ├── levels.js
│   ├── ui.js
│   └── audio.js
├── assets/
└── README.md
```
