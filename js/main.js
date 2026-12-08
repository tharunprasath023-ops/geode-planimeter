// Application bootstrap for GEODE PLANIMETER (G0830)

import { UIController } from "./ui.js";
import { Game } from "./game.js";

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const ui = new UIController();
  const game = new Game(canvas, ui);

  // Expose read-only debug handle if helpful in DevTools
  window.__GEODE_PLANIMETER__ = game;
});
