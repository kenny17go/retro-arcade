const TETROMINOES = {
  I: {
    color: "#43d7ff",
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
  },
  O: {
    color: "#ffd84a",
    matrix: [
      [1, 1],
      [1, 1]
    ]
  },
  T: {
    color: "#b26cff",
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  S: {
    color: "#6deb6d",
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ]
  },
  Z: {
    color: "#ff5c6d",
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ]
  },
  J: {
    color: "#5a7cff",
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  L: {
    color: "#ff9f43",
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  }
};

const PIECE_NAMES = Object.keys(TETROMINOES);

function cloneMatrix(matrix) {
  return matrix.map(row => [...row]);
}

function createPiece(name) {
  const definition = TETROMINOES[name];

  return {
    name,
    color: definition.color,
    matrix: cloneMatrix(definition.matrix),
    x: 0,
    y: 0,
    rotation: 0
  };
}

function rotateMatrix(matrix, direction = 1) {
  const n = matrix.length;
  const result = Array.from({ length: n }, () => Array(n).fill(0));

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (direction > 0) {
        result[x][n - 1 - y] = matrix[y][x];
      } else {
        result[n - 1 - x][y] = matrix[y][x];
      }
    }
  }

  return result;
}

class SevenBag {
  constructor() {
    this.queue = [];
  }

  reset() {
    this.queue = [];
  }

  refill() {
    const bag = [...PIECE_NAMES];

    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }

    this.queue.push(...bag);
  }

  ensure(count = 7) {
    while (this.queue.length < count) {
      this.refill();
    }
  }

  nextName() {
    this.ensure(1);
    return this.queue.shift();
  }

  peek(count = 5) {
    this.ensure(count);
    return this.queue.slice(0, count);
  }
}


/*
  Super Rotation System (SRS) kick tests.
  Coordinates below use canvas coordinates:
  +X = right, +Y = down.
*/
const SRS_KICKS_JLSTZ = {
  "0>1": [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],
  "1>0": [[0,0], [1,0], [1,1], [0,-2], [1,-2]],
  "1>2": [[0,0], [1,0], [1,1], [0,-2], [1,-2]],
  "2>1": [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],
  "2>3": [[0,0], [1,0], [1,-1], [0,2], [1,2]],
  "3>2": [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],
  "3>0": [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],
  "0>3": [[0,0], [1,0], [1,-1], [0,2], [1,2]]
};

const SRS_KICKS_I = {
  "0>1": [[0,0], [-2,0], [1,0], [-2,1], [1,-2]],
  "1>0": [[0,0], [2,0], [-1,0], [2,-1], [-1,2]],
  "1>2": [[0,0], [-1,0], [2,0], [-1,-2], [2,1]],
  "2>1": [[0,0], [1,0], [-2,0], [1,2], [-2,-1]],
  "2>3": [[0,0], [2,0], [-1,0], [2,-1], [-1,2]],
  "3>2": [[0,0], [-2,0], [1,0], [-2,1], [1,-2]],
  "3>0": [[0,0], [1,0], [-2,0], [1,2], [-2,-1]],
  "0>3": [[0,0], [-1,0], [2,0], [-1,-2], [2,1]]
};

function getSRSKickTests(pieceName, fromState, toState) {
  if (pieceName === "O") {
    return [[0, 0]];
  }

  const key = `${fromState}>${toState}`;

  if (pieceName === "I") {
    return SRS_KICKS_I[key] || [[0, 0]];
  }

  return SRS_KICKS_JLSTZ[key] || [[0, 0]];
}
