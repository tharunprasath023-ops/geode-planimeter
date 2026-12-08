// Grid data model & rendering for GEODE PLANIMETER

export const CELL_STATE = {
  UNCAPTURED: "uncaptured",
  CAPTURED: "captured",
  HAZARD: "hazard",
  BOUNDARY: "boundary",
  SPECIAL: "special",
  BLOCKED: "blocked"
};

export class Grid {
  constructor(levelConfig) {
    this.cols = levelConfig.cols;
    this.rows = levelConfig.rows;
    this.cells = [];
    this.wheels = levelConfig.wheels.map((w) => ({ ...w, spin: Math.random() * Math.PI * 2 }));
    this.captureFlashes = []; // { col, row, timer }

    this.initCells(levelConfig);
  }

  initCells(levelConfig) {
    this.cells = Array.from({ length: this.rows }, (_, r) =>
      Array.from({ length: this.cols }, (_, c) => ({
        col: c,
        row: r,
        state: CELL_STATE.UNCAPTURED,
        isSpecial: false,
        captureAnim: 0
      }))
    );

    for (const obs of levelConfig.obstacles || []) {
      if (this.inBounds(obs.col, obs.row)) {
        this.cells[obs.row][obs.col].state = CELL_STATE.BLOCKED;
      }
    }

    for (const sp of levelConfig.specials || []) {
      if (this.inBounds(sp.col, sp.row)) {
        this.cells[sp.row][sp.col].state = CELL_STATE.SPECIAL;
        this.cells[sp.row][sp.col].isSpecial = true;
      }
    }

    for (const hz of levelConfig.hazards || []) {
      if (this.inBounds(hz.col, hz.row)) {
        this.cells[hz.row][hz.col].state = CELL_STATE.HAZARD;
      }
    }
  }

  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  // Outer safe planimeter rim surrounds [0..cols-1] x [0..rows-1]
  isOnRim(col, row) {
    if (col < -1 || col > this.cols || row < -1 || row > this.rows) return false;
    return col === -1 || col === this.cols || row === -1 || row === this.rows;
  }

  inPlayableArea(col, row) {
    return col >= -1 && col <= this.cols && row >= -1 && row <= this.rows;
  }

  getCell(col, row) {
    if (!this.inBounds(col, row)) return null;
    return this.cells[row][col];
  }

  isSafeAnchor(col, row) {
    if (this.isOnRim(col, row)) return true;
    const cell = this.getCell(col, row);
    return cell !== null && cell.state === CELL_STATE.CAPTURED;
  }

  isNearWheel(col, row) {
    return this.wheels.some((w) => Math.abs(w.col - col) + Math.abs(w.row - row) <= 1);
  }

  getNearestWheel(col, row) {
    let best = null;
    let bestDist = Infinity;
    for (const w of this.wheels) {
      const d = Math.abs(w.col - col) + Math.abs(w.row - row);
      if (d < bestDist) {
        bestDist = d;
        best = w;
      }
    }
    return { wheel: best, dist: bestDist };
  }

  getStats() {
    let captured = 0;
    let totalCapturable = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const st = this.cells[r][c].state;
        if (st !== CELL_STATE.BLOCKED && st !== CELL_STATE.HAZARD) {
          totalCapturable++;
        }
        if (st === CELL_STATE.CAPTURED) {
          captured++;
        }
      }
    }
    const totalGrid = this.cols * this.rows;
    const percent = Math.round((captured / Math.max(1, totalGrid)) * 100);
    return { captured, totalGrid, totalCapturable, percent };
  }

  triggerCaptureAnim(capturedCells) {
    for (const pos of capturedCells) {
      const cell = this.getCell(pos.col, pos.row);
      if (cell) {
        cell.captureAnim = 1.0;
      }
    }
  }

  update(dt, isTracing) {
    const wheelSpeed = isTracing ? 3.8 : 1.35;
    for (const w of this.wheels) {
      w.spin += dt * wheelSpeed;
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.cells[r][c].captureAnim > 0) {
          this.cells[r][c].captureAnim = Math.max(0, this.cells[r][c].captureAnim - dt * 1.8);
        }
      }
    }
  }
}
