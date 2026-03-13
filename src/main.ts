/**
 * main.ts — Betonmolen AI interactive cartoon
 *
 * A divine-industrial concrete mixer that crunches ideas into
 * TypeScript toy programs. Touch-friendly, responsive, animated.
 */

import { BetonmolenScene } from './scene';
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
