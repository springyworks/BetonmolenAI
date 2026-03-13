/**
 * main.ts — Betonmolen AI interactive cartoon
 *
 * A divine-industrial concrete mixer that crunches ideas into
 * TypeScript toy programs. Touch-friendly, responsive, animated.
 */

import { BetonmolenScene, type HitTarget, type IdeaBall } from './scene';
import { generateToyProgram, highlightTS } from './code-gen';

// ═══════════════════════════════════════════════════
//  CANVAS SETUP
// ═══════════════════════════════════════════════════

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const ideaField = document.getElementById('ideaField') as HTMLInputElement;
const throwBtn = document.getElementById('throwBtn') as HTMLButtonElement;
const codeOutput = document.getElementById('code-output') as HTMLDivElement;
const codeArea = document.getElementById('codeArea') as HTMLPreElement;

let W = 0, H = 0;

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.resize(W, H);
}

const scene = new BetonmolenScene(ctx, window.innerWidth, window.innerHeight);
window.addEventListener('resize', resize);
resize();

// ═══════════════════════════════════════════════════
//  INTERACTION — throw ideas into the mixer
// ═══════════════════════════════════════════════════

let busy = false;

function throwIdea(): void {
  const idea = ideaField.value.trim();
  if (!idea || busy) return;
  busy = true;
  ideaField.value = '';

  // 1. Animate the idea ball flying into the mixer
  scene.throwIdea(idea);

  // 2. Generate the toy program (delay to sync with animation)
  const program = generateToyProgram(idea);

  setTimeout(() => {
    // 3. Show the code output panel with typewriter effect
    codeOutput.classList.add('visible');
    codeArea.innerHTML = '';
    document.querySelector('#code-output .code-title')!.textContent = `// ${program.title}`;

    const highlighted = highlightTS(program.code);
    typewriter(codeArea, highlighted, 0, () => {
      // 4. Emit code fragments from the mixer spout
      scene.emitCode(program.code);
      busy = false;
    });
  }, 1800);
}

throwBtn.addEventListener('click', throwIdea);
ideaField.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Enter') throwIdea();
});

// ═══════════════════════════════════════════════════
//  TYPEWRITER EFFECT
// ═══════════════════════════════════════════════════

function typewriter(
  el: HTMLElement,
  html: string,
  i: number,
  done: () => void,
): void {
  if (i >= html.length) { done(); return; }

  // Skip HTML tags instantly
  if (html[i] === '<') {
    const close = html.indexOf('>', i);
    if (close !== -1) {
      el.innerHTML = html.slice(0, close + 1);
      requestAnimationFrame(() => typewriter(el, html, close + 1, done));
      return;
    }
  }

  el.innerHTML = html.slice(0, i + 1);
  // Vary speed slightly for organic feel
  const delay = html[i] === '\n' ? 40 : 12 + Math.random() * 8;
  setTimeout(() => typewriter(el, html, i + 1, done), delay);
}

// ═══════════════════════════════════════════════════
//  DEMO IDEAS (auto-throw one after 3s if user hasn't)
// ═══════════════════════════════════════════════════

const DEMO_IDEAS = [
  'happiness', 'gravity', 'donuts', 'time travel',
  'kittens', 'chaos', 'recursion', 'dance',
];

let userInteracted = false;

ideaField.addEventListener('focus', () => { userInteracted = true; });

setTimeout(() => {
  if (!userInteracted && !busy) {
    ideaField.value = DEMO_IDEAS[Math.floor(Math.random() * DEMO_IDEAS.length)];
    throwIdea();
  }
}, 3500);

// ═══════════════════════════════════════════════════
//  POINTER / TOUCH INTERACTION ON CANVAS
// ═══════════════════════════════════════════════════

let dragging: HitTarget = { kind: 'none' };
let dragStartX = 0;
let dragStartY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let pointerVX = 0;
let pointerVY = 0;

/** Convert pointer event coords to canvas-space coords */
function canvasCoords(e: PointerEvent | Touch): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left),
    y: (e.clientY - rect.top),
  };
}

canvas.addEventListener('pointerdown', (e: PointerEvent) => {
  if (e.button !== 0) return; // left button / first finger only
  const { x, y } = canvasCoords(e);
  const hit = scene.hitTest(x, y);
  dragging = hit;
  dragStartX = x;
  dragStartY = y;
  lastPointerX = x;
  lastPointerY = y;
  pointerVX = 0;
  pointerVY = 0;

  canvas.setPointerCapture(e.pointerId);
  userInteracted = true;

  // Immediate feedback on tap
  if (hit.kind === 'smallai') {
    scene.pokeSmallAI();
  } else if (hit.kind === 'hopper') {
    scene.tapHopper();
  }
});

canvas.addEventListener('pointermove', (e: PointerEvent) => {
  if (dragging.kind === 'none') {
    // Hover cursor changes
    const { x, y } = canvasCoords(e);
    const hit = scene.hitTest(x, y);
    canvas.style.cursor = hit.kind === 'none' ? 'default'
      : hit.kind === 'drum' ? 'grab'
      : hit.kind === 'idea' ? 'grab'
      : hit.kind === 'smallai' ? 'pointer'
      : hit.kind === 'hopper' ? 'pointer'
      : 'default';
    return;
  }

  const { x, y } = canvasCoords(e);
  const dx = x - lastPointerX;
  const dy = y - lastPointerY;
  pointerVX = dx;
  pointerVY = dy;

  if (dragging.kind === 'drum') {
    scene.spinDrum(dx);
    canvas.style.cursor = 'grabbing';
  } else if (dragging.kind === 'idea') {
    scene.moveIdea(dragging.idea, x, y);
    canvas.style.cursor = 'grabbing';
  }

  lastPointerX = x;
  lastPointerY = y;
});

canvas.addEventListener('pointerup', (e: PointerEvent) => {
  const { x, y } = canvasCoords(e);

  if (dragging.kind === 'drum') {
    scene.releaseDrum();
  } else if (dragging.kind === 'idea') {
    scene.flingIdea(dragging.idea, pointerVX, pointerVY);
  } else if (dragging.kind === 'none') {
    // Tap on empty space: if user has typed text, create an idea ball at tap point
    const text = ideaField.value.trim();
    if (text && !busy) {
      const idea = scene.createIdeaAt(text, x, y);
      // Give it velocity toward the hopper
      const hopperX = W * 0.38;
      const hopperY = H * 0.22;
      idea.vx = (hopperX - x) / 80;
      idea.vy = (hopperY - y) / 80 - 3;
      ideaField.value = '';

      // Trigger the code generation
      busy = true;
      const program = generateToyProgram(text);
      setTimeout(() => {
        codeOutput.classList.add('visible');
        codeArea.innerHTML = '';
        document.querySelector('#code-output .code-title')!.textContent = `// ${program.title}`;
        const highlighted = highlightTS(program.code);
        typewriter(codeArea, highlighted, 0, () => {
          scene.emitCode(program.code);
          busy = false;
        });
      }, 1800);
    }
  }

  canvas.style.cursor = 'default';
  dragging = { kind: 'none' };
});

canvas.addEventListener('pointercancel', () => {
  if (dragging.kind === 'drum') scene.releaseDrum();
  dragging = { kind: 'none' };
  canvas.style.cursor = 'default';
});

// Prevent default touch behavior on the canvas (scrolling, zooming)
canvas.style.touchAction = 'none';

// ═══════════════════════════════════════════════════
//  ANIMATION LOOP
// ═══════════════════════════════════════════════════

let lastTime = performance.now();

function frame(now: number): void {
  const dt = (now - lastTime) / 16.67; // normalize to ~60fps
  lastTime = now;

  scene.update(dt);
  scene.render();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
