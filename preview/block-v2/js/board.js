class Board {
  constructor(columns = 10, rows = 20) {
    this.columns = columns;
    this.rows = rows;
    this.grid = this.createEmptyGrid();
  }

  createEmptyGrid() {
    return Array.from({ length: this.rows }, () => Array(this.columns).fill(null));
  }

  reset() {
    this.grid = this.createEmptyGrid();
  }

  collides(piece, offsetX = 0, offsetY = 0, matrix = piece.matrix) {
    for (let y = 0; y < matrix.length; y++) {
      for (let x = 0; x < matrix[y].length; x++) {
        if (!matrix[y][x]) continue;

        const boardX = piece.x + x + offsetX;
        const boardY = piece.y + y + offsetY;

        if (boardX < 0 || boardX >= this.columns || boardY >= this.rows) {
          return true;
        }

        if (boardY >= 0 && this.grid[boardY][boardX]) {
          return true;
        }
      }
    }

    return false;
  }

  merge(piece) {
    let aboveTop = false;

    for (let y = 0; y < piece.matrix.length; y++) {
      for (let x = 0; x < piece.matrix[y].length; x++) {
        if (!piece.matrix[y][x]) continue;

        const boardX = piece.x + x;
        const boardY = piece.y + y;

        if (boardY < 0) {
          aboveTop = true;
          continue;
        }

        this.grid[boardY][boardX] = piece.color;
      }
    }

    return aboveTop;
  }

  clearCompletedLines() {
    let cleared = 0;

    for (let y = this.rows - 1; y >= 0; y--) {
      if (this.grid[y].every(cell => cell !== null)) {
        this.grid.splice(y, 1);
        this.grid.unshift(Array(this.columns).fill(null));
        cleared++;
        y++;
      }
    }

    return cleared;
  }
}
