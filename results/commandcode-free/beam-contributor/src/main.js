'use strict';

(function () {
  const Core = (typeof window !== 'undefined' && window.SnakeCore) || (typeof globalThis !== 'undefined' && globalThis.SnakeCore) || {};
  const createGame = Core.createGame;
  if (!createGame) return;

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highscore');
  const speedEl = document.getElementById('speed');
  const stateEl = document.getElementById('state');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayMsg = document.getElementById('overlay-msg');

  const CELL = 20; // grid size
  const COLORS = {
    bg: '#0f172a',
    grid: '#1e293b',
    snakeHead: '#22c55e',
    snakeBody: '#16a34a',
    food: '#f97316',
  };

  let game = createGame();
  let dpr = window.devicePixelRatio || 1;
  let cellSize = 0;

  function resize() {
    const wrap = canvas.parentElement;
    const max = Math.min(wrap.clientWidth, wrap.clientHeight || wrap.clientWidth);
    const size = Math.max(200, max);
    dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    cellSize = size / CELL;
  }

  function speedMs(level) {
    return Math.max(60, 200 - (level - 1) * 15);
  }

  let timer = null;
  function schedule() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (game.status !== 'playing') return;
    timer = setTimeout(() => {
      game.tick();
      draw();
      updateHUD();
      if (game.status === 'playing') schedule();
      else onStateChange();
    }, speedMs(game.speedLevel));
  }

  function onStateChange() {
    updateHUD();
    draw();
    updateOverlay();
    if (game.status === 'playing') schedule();
  }

  function updateHUD() {
    scoreEl.textContent = String(game.score);
    highScoreEl.textContent = String(game.highScore);
    speedEl.textContent = String(game.speedLevel);
    stateEl.textContent = game.status;
  }

  function draw() {
    const s = game.getState();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = canvas.width / dpr;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, size, size);
    // grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 0.5;
    for (let i = 1; i < CELL; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(size, i * cellSize);
      ctx.stroke();
    }
    // food
    if (s.food) {
      ctx.fillStyle = COLORS.food;
      ctx.fillRect(s.food.x * cellSize + 2, s.food.y * cellSize + 2, cellSize - 4, cellSize - 4);
    }
    // snake
    s.snake.forEach((c, idx) => {
      ctx.fillStyle = idx === 0 ? COLORS.snakeHead : COLORS.snakeBody;
      ctx.fillRect(c.x * cellSize + 1, c.y * cellSize + 1, cellSize - 2, cellSize - 2);
    });
  }

  function updateOverlay() {
    const st = game.status;
    let show = false;
    let title = '';
    let msg = '';
    if (st === 'ready') { show = true; title = 'Snake'; msg = 'Press Space or Enter to start'; }
    else if (st === 'paused') { show = true; title = 'Paused'; msg = 'Press Space or Enter to resume'; }
    else if (st === 'gameover') { show = true; title = 'Game Over'; msg = 'Press R to restart'; }
    else if (st === 'won') { show = true; title = 'You Win!'; msg = 'Press R to restart'; }
    overlay.style.display = show ? 'flex' : 'none';
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
  }

  function handleDir(name) {
    if (game.status !== 'playing' && game.status !== 'paused') return;
    game.setDirection(name);
  }

  document.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') { e.preventDefault(); handleDir('up'); }
    else if (key === 'ArrowDown' || key === 's' || key === 'S') { e.preventDefault(); handleDir('down'); }
    else if (key === 'ArrowLeft' || key === 'a' || key === 'A') { e.preventDefault(); handleDir('left'); }
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') { e.preventDefault(); handleDir('right'); }
    else if (key === ' ' || key === 'Enter') {
      e.preventDefault();
      if (game.status === 'playing') { game.pause(); }
      else if (game.status === 'paused') { game.resume(); }
      else if (game.status === 'ready') { game.start(); }
      else { game.restart(); game.start(); }
      onStateChange();
    } else if (key === 'r' || key === 'R') {
      e.preventDefault();
      game.restart();
      game.start();
      onStateChange();
    }
  });

  // touch swipe
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length) {
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      handleDir(dx > 0 ? 'right' : 'left');
    } else {
      handleDir(dy > 0 ? 'down' : 'up');
    }
  }, { passive: true });

  window.addEventListener('blur', () => {
    if (game.status === 'playing') {
      game.pause();
      onStateChange();
    }
  });

  window.addEventListener('resize', () => {
    resize();
    draw();
  });

  resize();
  updateHUD();
  updateOverlay();
  draw();
})();