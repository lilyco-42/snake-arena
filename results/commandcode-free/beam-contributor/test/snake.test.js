'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, spawnFood, loadHighScore, saveHighScore, createHighScoreStore, normalizeDirection, SnakeGame } = require('../src/snake.js');

test('initial state', () => {
  const g = createGame();
  const s = g.getState();
  assert.equal(s.status, 'ready');
  assert.equal(s.score, 0);
  assert.equal(s.speedLevel, 1);
  assert.equal(s.snake.length, 3);
  assert.deepEqual(s.direction, { x: 1, y: 0 });
  assert.ok(s.food);
});

test('movement', () => {
  const g = createGame();
  g.start();
  const before = g.getState().snake[0];
  g.tick();
  const after = g.getState().snake[0];
  assert.deepEqual(after, { x: before.x + 1, y: before.y });
  assert.equal(g.getState().snake.length, 3);
});

test('valid turn', () => {
  const g = createGame();
  g.start();
  assert.equal(g.setDirection('up'), true);
  g.tick();
  assert.deepEqual(g.getState().direction, { x: 0, y: -1 });
});

test('180-degree reversal rejection', () => {
  const g = createGame();
  g.start();
  assert.equal(g.setDirection('left'), false);
  // queued then attempt reverse of queued
  g.setDirection('up');
  assert.equal(g.setDirection('down'), false);
});

test('eating growth score', () => {
  const g = createGame({ rng: () => 0 });
  g.start();
  // place food directly ahead
  g.food = { x: g.snake[0].x + 1, y: g.snake[0].y };
  const lenBefore = g.snake.length;
  const scoreBefore = g.score;
  g.tick();
  assert.equal(g.snake.length, lenBefore + 1);
  assert.equal(g.score, scoreBefore + 10);
});

test('wall collision', () => {
  const g = createGame();
  g.start();
  // move to wall
  for (let i = 0; i < 20; i++) g.setDirection('right');
  // force head near right wall
  g.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
  g.direction = { x: 1, y: 0 };
  g.pending = [];
  g.tick();
  assert.equal(g.status, 'gameover');
});

test('self collision', () => {
  const g = createGame();
  g.start();
  // create a loop where head hits body
  g.snake = [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 6, y: 6 },
    { x: 6, y: 5 },
  ];
  g.direction = { x: 0, y: -1 };
  g.pending = [];
  // head moves up into (5,4) no collision; instead set to hit body: move left into (4,5)? body none. 
  // Make head move into (6,5) which is body index 3? Actually body includes (6,5). direction right? head (5,5)->(6,5) collision
  g.direction = { x: 0, y: 1 };
  g.tick();
  assert.equal(g.status, 'gameover');
});

test('tail vacating move', () => {
  const g = createGame();
  g.start();
  // snake length 3 in a row; move into tail cell after tail vacates (non-eating)
  g.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  g.direction = { x: -1, y: 0 }; // left toward (2,5) not tail; instead arrange U? 
  // We want head moves to current tail cell (3,5) after tail leaves. Set head (4? no). 
  // Simple: snake [ (5,5),(4,5),(3,5) ], direction left from (5,5) -> (4,5) which is body, would collide normally; but if (4,5) is second and tail is (3,5), not vacating. 
  // Use 2-length? initial length 3 min. Instead scenario: snake forms L so tail vacates into head target.
  g.snake = [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 4, y: 4 }];
  g.direction = { x: -1, y: 0 }; // head (5,5)->(4,5) empty
  // not tail vacating. Let's do known: head moves into tail cell (last element) when tail will pop.
  g.snake = [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }];
  // tail is (3,2). Move head right? (2,2)->(3,2) equals tail, tail vacates -> allowed
  g.direction = { x: 1, y: 0 };
  g.food = { x: 99, y: 99 }; // not eating
  g.tick();
  assert.notEqual(g.status, 'gameover');
  assert.deepEqual(g.getState().snake[0], { x: 3, y: 2 });
});

test('win on full board', () => {
  const g = createGame();
  g.start();
  // fill board except one empty cell for food? Simulate by making snake all cells then tick impossible. 
  // Instead set snake to all 400 cells and food null -> but status should become won when no food spawn.
  // Easiest: make snake occupy 399 cells, food on last, tick eats -> spawnFood returns null -> won
  const cells = [];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) cells.push({ x, y });
  // snake first 399, food last
  g.snake = cells.slice(0, 399);
  g.food = cells[399];
  g.direction = { x: 1, y: 0 }; // may be invalid but tick uses head+dir; ensure lands on food
  // set head adjacent? Simpler: override by moving head to cell before food. Instead trust eat detection: set newHead manually via direction.
  // Make head = (18,19), food=(19,19), direction right
  g.snake = [{ x: 18, y: 19 }].concat(cells.slice(0, 398).filter(c => !(c.x === 18 && c.y === 19)));
  // ensure no duplicates
  const seen = new Set();
  const uniq = [];
  for (const c of g.snake) { const k = c.x + ',' + c.y; if (seen.has(k)) continue; seen.add(k); uniq.push(c); }
  // rebuild snake as 399 unique including head at (18,19)
  const rest = cells.filter(c => !(c.x === 18 && c.y === 19)).slice(0, 398);
  g.snake = [{ x: 18, y: 19 }, ...rest];
  g.food = { x: 19, y: 19 };
  g.direction = { x: 1, y: 0 };
  g.pending = [];
  g.tick();
  assert.equal(g.status, 'won');
});

test('speed leveling cap', () => {
  const g = createGame();
  g.start();
  // eat 50 foods -> level should cap at 10
  for (let i = 0; i < 50; i++) {
    // place food ahead
    const head = g.snake[0];
    g.food = { x: head.x + 1, y: head.y }; // may be wall; instead use tick with food set then reset snake position?
    // To avoid walls, teleport snake head to safe area before each eat
    g.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    g.direction = { x: 1, y: 0 };
    g.pending = [];
    g.food = { x: 6, y: 5 };
    g.tick();
  }
  assert.equal(g.speedLevel, 10);
});

test('pause resume restart', () => {
  const g = createGame();
  g.start();
  assert.equal(g.status, 'playing');
  g.pause();
  assert.equal(g.status, 'paused');
  const score = g.score;
  g.tick(); // should not move while paused
  assert.equal(g.score, score);
  g.resume();
  assert.equal(g.status, 'playing');
  g.restart();
  assert.equal(g.status, 'ready');
  assert.equal(g.score, 0);
  assert.equal(g.snake.length, 3);
});

test('corrupted localStorage fallback', () => {
  const storage = {
    getItem: () => '{bad json',
    setItem: () => {},
    removeItem: () => {},
  };
  const g = createGame({ storage });
  assert.equal(g.highScore, 0);
  // missing
  const storage2 = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  const g2 = createGame({ storage: storage2 });
  assert.equal(g2.highScore, 0);
  // loadHighScore direct corrupted
  const bad = { getItem: () => 'notanumber', setItem: () => {}, removeItem: () => {} };
  assert.equal(loadHighScore(bad), 0);
  // in-memory fallback when no storage
  assert.equal(loadHighScore(null), 0);
});

test('spawnFood only empty cells', () => {
  const snake = [];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (!(x === 0 && y === 0)) snake.push({ x, y });
  // only (0,0) empty
  const f = spawnFood(snake, 20, () => 0);
  assert.deepEqual(f, { x: 0, y: 0 });
  // full board
  const full = [];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) full.push({ x, y });
  assert.equal(spawnFood(full, 20), null);
});

test('saveHighScore persists', () => {
  const store = {};
  const storage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; },
    removeItem: (k) => { delete store[k]; },
  };
  saveHighScore(42, storage);
  assert.equal(loadHighScore(storage), 42);
});