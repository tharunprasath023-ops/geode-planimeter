// Territory tracing & flood-fill enclosed area calculation

import { CELL_STATE } from "./grid.js";

function keyOf(col, row) {
  return `${col},${row}`;
}

export class TerritorySystem {
  constructor(grid) {
    this.grid = grid;
    this.armed = false; // Player activated tracing mode
    this.path = []; // Array of { col, row } currently in BOUNDARY state
    this.startAnchor = null; // Safe cell where path exited into uncaptured territory
    this.lastMessage = "";
  }

  reset(grid) {
    this.grid = grid;
    this.armed = false;
    this.path = [];
    this.startAnchor = null;
    this.lastMessage = "";
  }

  canActivateAt(col, row) {
    if (!this.grid.isSafeAnchor(col, row)) return false;
    // Allow activation near a Boundary Wheel on the rim OR on any already-captured cell
    if (this.grid.isOnRim(col, row)) {
      return this.grid.isNearWheel(col, row);
    }
    return true;
  }

  toggleArm(col, row) {
    if (this.path.length > 0) {
      // Already actively tracing inside grid: don't toggle off accidentally; user closes loop or cancels
      return { action: "active", message: "Return to the safe rim or captured territory to close the boundary!" };
    }

    if (this.armed) {
      this.armed = false;
      return { action: "disarmed", message: "Tracing disarmed." };
    }

    if (!this.canActivateAt(col, row)) {
      return {
        action: "denied",
        message: "Approach a glowing Boundary Wheel (or captured border) first!"
      };
    }

    this.armed = true;
    this.startAnchor = { col, row };
    return { action: "armed", message: "Tracing ARMED! Step into the grid to draw a boundary." };
  }

  cancelTrace() {
    for (const pos of this.path) {
      const cell = this.grid.getCell(pos.col, pos.row);
      if (cell && cell.state === CELL_STATE.BOUNDARY) {
        cell.state = cell.isSpecial ? CELL_STATE.SPECIAL : CELL_STATE.UNCAPTURED;
      }
    }
    const anchor = this.startAnchor ? { ...this.startAnchor } : null;
    this.path = [];
    this.armed = false;
    this.startAnchor = null;
    return anchor;
  }

  // Called when player attempts to step from (prevCol, prevRow) to (nextCol, nextRow)
  handleStep(prevCol, prevRow, nextCol, nextRow) {
    // 1. Moving on safe cells before entering uncaptured grid
    if (this.path.length === 0) {
      if (this.grid.isSafeAnchor(nextCol, nextRow)) {
        if (this.armed) {
          this.startAnchor = { col: nextCol, row: nextRow };
        }
        return { allowed: true, event: "move_safe" };
      }

      // Stepping into the interior grid
      const targetCell = this.grid.getCell(nextCol, nextRow);
      if (!targetCell) return { allowed: false, event: "oob" };

      if (targetCell.state === CELL_STATE.BLOCKED) {
        return { allowed: false, event: "blocked", message: "Blocked by quartz pillar!" };
      }

      if (targetCell.state === CELL_STATE.HAZARD) {
        return { allowed: false, event: "hazard_touch", message: "Resonant crystal core! Keep clear!" };
      }

      if (!this.armed) {
        return {
          allowed: false,
          event: "not_armed",
          message: "Approach a Boundary Wheel and press SPACE to activate tracing!"
        };
      }

      // Begin boundary path!
      this.startAnchor = { col: prevCol, row: prevRow };
      targetCell.state = CELL_STATE.BOUNDARY;
      this.path.push({ col: nextCol, row: nextRow });
      return { allowed: true, event: "trace_step" };
    }

    // 2. Currently tracing inside the grid (this.path.length > 0)
    // Check if returning to a safe anchor (closing the boundary!)
    if (this.grid.isSafeAnchor(nextCol, nextRow)) {
      // If stepping straight back onto startAnchor with only 1 cell traced, backtrack cleanly
      if (
        this.path.length === 1 &&
        this.startAnchor &&
        nextCol === this.startAnchor.col &&
        nextRow === this.startAnchor.row
      ) {
        const popped = this.path.pop();
        const cell = this.grid.getCell(popped.col, popped.row);
        if (cell) {
          cell.state = cell.isSpecial ? CELL_STATE.SPECIAL : CELL_STATE.UNCAPTURED;
        }
        this.startAnchor = { col: nextCol, row: nextRow };
        return { allowed: true, event: "backtrack_safe" };
      }

      // Require at least 2 cells in path to form a valid boundary capture
      if (this.path.length < 2) {
        return {
          allowed: false,
          event: "too_short",
          message: "Trace at least 2 cells before closing the boundary!"
        };
      }

      const captureResult = this.closeAndCapture({ col: nextCol, row: nextRow });
      return {
        allowed: true,
        event: "captured",
        ...captureResult
      };
    }

    // Check interior target cell
    const targetCell = this.grid.getCell(nextCol, nextRow);
    if (!targetCell) return { allowed: false, event: "oob" };

    if (targetCell.state === CELL_STATE.BLOCKED) {
      return { allowed: false, event: "blocked", message: "Cannot trace through blocked crystal!" };
    }

    if (targetCell.state === CELL_STATE.HAZARD) {
      return { allowed: false, event: "hazard_touch", message: "Touched resonant crystal hazard!" };
    }

    // Backtrack 1 step if stepping onto the previous path cell
    if (this.path.length >= 2) {
      const secondLast = this.path[this.path.length - 2];
      if (secondLast.col === nextCol && secondLast.row === nextRow) {
        const removed = this.path.pop();
        const remCell = this.grid.getCell(removed.col, removed.row);
        if (remCell) {
          remCell.state = remCell.isSpecial ? CELL_STATE.SPECIAL : CELL_STATE.UNCAPTURED;
        }
        return { allowed: true, event: "backtrack" };
      }
    }

    // Prevent crossing earlier active boundary cells
    if (targetCell.state === CELL_STATE.BOUNDARY) {
      return { allowed: false, event: "self_cross", message: "Cannot cross your own active boundary!" };
    }

    // Extend boundary path
    targetCell.state = CELL_STATE.BOUNDARY;
    this.path.push({ col: nextCol, row: nextRow });
    return { allowed: true, event: "trace_step" };
  }

  // BFS shortest path through safe anchors (RIM + CAPTURED) from endAnchor to startAnchor
}
