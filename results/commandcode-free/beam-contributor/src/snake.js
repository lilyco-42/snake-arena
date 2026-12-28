'use strict';

const GRID_SIZE = 20;
const MAX_SPEED_LEVEL = 10;
const FOOD_SCORE = 10;
const FOODS_PER_LEVEL = 5;
const HIGH_SCORE_KEY = 'snake.highscore';

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const DIR_ALIASES = {
  up: 'up', arrowup: 'up', w: 'up',
  down: 'down', arrowdown: 'down', s: 'down',
  left: 'left', arrowleft: 'left', a: 'left',
  right: 'right', arrowright: 'right', d: 'right',
};

function normalizeDirection(input) {
  if (input == null) return null;
  if (typeof input === 'object') {
    const x = Number(input.x);
    const y = Number(input.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    // match known
    for (const k of Object.keys(DIRECTIONS)) {
      if (DIRECTIONS[k].x === x && DIRECTIONS[k].y === y) return DIRECTIONS[k];
    }
    if ((x === 0 && (y === -1 || y === 1)) || (y === 0 && (x === -1 || x === 1))) {
      return { x: x === 0 ? 0 : (x > 0 ? 1 : -1), y: y === 0 ? 0 : (y > 0 ? 1 : -1) };
    }
    return null;
  }
  const key = String(input).toLowerCase().replace(/\s+/g, '');
  const name = DIR_ALIASES[key] || DIR_ALIASES[key.replace('arrow', '')];
  if (!name) return null;
  return DIRECTIONS[name];
}

function getStorage(explicit) {
  if (explicit) return explicit;
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      const t = '__snake_probe__';
      localStorage.setItem(t, '1');
      localStorage.removeItem(t);
      return localStorage;
    }
  } catch (e) { /* ignore */ }
  return null;
}

let memoryHighScore = 0;

function parseHighScore(raw) {
  if (raw == null) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

function loadHighScore(storage) {
  const s = getStorage(storage);
  if (!s) return memoryHighScore;
  try {
    const raw = s.getItem(HIGH_SCORE_KEY);
    const val = parseHighScore(raw);
    if (val == null) {
      // corrupted or missing -> fallback memory, try to clean
      try { s.removeItem(HIGH_SCORE_KEY); } catch (e) { /* ignore */ }
      return memoryHighScore;
    }
    memoryHighScore = Math.max(memoryHighScore, val);
    return val;
  } catch (e) {
    return memoryHighScore;
  }
}

function saveHighScore(value, storage) {
  const v = Math.max(0, Math.floor(Number(value) || 0));
  memoryHighScore = Math.max(memoryHighScore, v);
  const s = getStorage(storage);
  if (s) {
    try { s.setItem(HIGH_SCORE_KEY, String(v)); } catch (e) { /* ignore */ }
  }
  return memoryHighScore;
}

function createHighScoreStore(storage) {
  let memory = 0;
  function s() { return getStorage(storage); }
  return {
    load() {
      const st = s();
      if (!st) return memory;
      try {
        const raw = st.getItem(HIGH_SCORE_KEY);
        const val = parseHighScore(raw);
        if (val == null) {
          try { st.removeItem(HIGH_SCORE_KEY); } catch (e) {}
          return memory;
        }
        memory = Math.max(memory, val);
        return val;
      } catch (e) {
        return memory;
      }
    },
    save(value) {
      const v = Math.max(0, Math.floor(Number(value) || 0));
      memory = Math.max(memory, v);
      const st = s();
      if (st) {
        try { st.setItem(HIGH_SCORE_KEY, String(v)); } catch (e) {}
      }
      return memory;
    },
    get memory() { return memory; },
  };
}

function spawnFood(snake, size, rng) {
  const r = typeof rng === 'function' ? rng : Math.random;
  const occupied = new Set(snake.map(c => c.x + ',' + c.y));
  const empty = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!occupied.has(x + ',' + y)) empty.push({ x, y });
    }
  }
  if (empty.length === 0) return null;
  const idx = Math.floor(r() * empty.length);
  const cell = empty[Math.min(empty.length - 1, Math.max(0, idx))];
  return { x: cell.x, y: cell.y };
}

function initialSnake() {
  return [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
}

class SnakeGame {
  constructor(options) {
    options = options || {};
    this.size = options.size || GRID_SIZE;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.storage = options.storage;
    this.maxSpeedLevel = options.maxSpeedLevel || MAX_SPEED_LEVEL;
    this.foodsPerLevel = options.foodsPerLevel || FOODS_PER_LEVEL;
    this.highScoreStore = options.highScoreStore || createHighScoreStore(this.storage);
    this.reset();
  }

  reset() {
    this.snake = initialSnake().map(c => ({ x: c.x, y: c.y }));
    this.direction = { x: 1, y: 0 };
    this.pending = [];
    this.score = 0;
    this.foodsEaten = 0;
    this.speedLevel = 1;
    this.status = 'ready';
    this.food = spawnFood(this.snake, this.size, this.rng);
    this.highScore = this.highScoreStore.load();
    // sync memory
    memoryHighScore = Math.max(memoryHighScore, this.highScore);
  }

  get state() { return this.status; }
  get level() { return this.speedLevel; }
  move() { return this.tick(); }
  update() { return this.tick(); }
  step() { return this.tick(); }

  restart() {
    this.reset();
    return this;
  }

  start() {
    if (this.status === 'ready' || this.status === 'paused') {
      this.status = 'playing';
    } else if (this.status === 'gameover' || this.status === 'won') {
      this.reset();
      this.status = 'playing';
    }
    return this;
  }

  pause() {
    if (this.status === 'playing') this.status = 'paused';
    return this;
  }

  resume() {
    if (this.status === 'paused') this.status = 'playing';
    return this;
  }

  togglePause() {
    if (this.status === 'playing') this.pause();
    else if (this.status === 'paused') this.resume();
    else if (this.status === 'ready') this.start();
    else if (this.status === 'gameover' || this.status === 'won') { this.restart(); this.start(); }
    return this;
  }

  setDirection(input) {
    const d = normalizeDirection(input);
    if (!d) return false;
    const last = this.pending.length ? this.pending[this.pending.length - 1] : this.direction;
    // reject 180
    if (d.x === -last.x && d.y === -last.y) return false;
    // ignore exact duplicate consecutive
    if (d.x === last.x && d.y === last.y) return false;
    this.pending.push(d);
    if (this.pending.length > 2) this.pending.shift();
    return true;
  }

  tick() {
    if (this.status !== 'playing') return this;
    if (this.pending.length) this.direction = this.pending.shift();
    const head = this.snake[0];
    const newHead = { x: head.x + this.direction.x, y: head.y + this.direction.y };

    // wall collision
    if (newHead.x < 0 || newHead.x >= this.size || newHead.y < 0 || newHead.y >= this.size) {
      this._gameOver();
      return this;
    }

    const willEat = !!this.food && newHead.x === this.food.x && newHead.y === this.food.y;
    const bodyToCheck = willEat ? this.snake : this.snake.slice(0, -1);
    if (bodyToCheck.some(c => c.x === newHead.x && c.y === newHead.y)) {
      this._gameOver();
      return this;
    }

    this.snake.unshift(newHead);
    if (willEat) {
      this.score += FOOD_SCORE;
      this.foodsEaten += 1;
      this.speedLevel = Math.min(1 + Math.floor(this.foodsEaten / this.foodsPerLevel), this.maxSpeedLevel);
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.highScoreStore.save(this.highScore);
      }
      this.food = spawnFood(this.snake, this.size, this.rng);
      if (this.food === null) {
        this._win();
      }
    } else {
      this.snake.pop();
    }
    return this;
  }

  _gameOver() {
    this.status = 'gameover';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.highScoreStore.save(this.highScore);
    }
  }

  _win() {
    this.status = 'won';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.highScoreStore.save(this.highScore);
    }
  }

  getState() {
    return {
      snake: this.snake.map(c => ({ x: c.x, y: c.y })),
      direction: { x: this.direction.x, y: this.direction.y },
      food: this.food ? { x: this.food.x, y: this.food.y } : null,
      score: this.score,
      highScore: this.highScore,
      speedLevel: this.speedLevel,
      status: this.status,
      foodsEaten: this.foodsEaten,
      size: this.size,
    };
  }
}

function createGame(options) {
  return new SnakeGame(options);
}

// attach statics to SnakeGame for class-style usage
Object.assign(SnakeGame, {
  GRID_SIZE, MAX_SPEED_LEVEL, FOOD_SCORE, FOODS_PER_LEVEL, HIGH_SCORE_KEY,
  DIRECTIONS, normalizeDirection, spawnFood, initialSnake,
  createGame, Game: SnakeGame, loadHighScore, saveHighScore,
  createHighScoreStore, parseHighScore,
});

const api = SnakeGame;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
  module.exports.default = api;
}
if (typeof window !== 'undefined') {
  window.SnakeCore = window.SnakeCore || api;
}
if (typeof globalThis !== 'undefined' && !globalThis.SnakeCore) {
  globalThis.SnakeCore = api;
}