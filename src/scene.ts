/**
 * scene.ts — The Betonmolen AI Scene
 * 
 * Ligne-clair cartoon: a divine-industrial concrete mixer that
 * crunches ideas and produces TypeScript toy programs.
 * A small child-AI imitates the big machine with tiny fake outputs.
 */

import { LigneClairRenderer, type Vec2 } from './ligne-clair';

// ═══════════════════════════════════════════════════
//  ANIMATION STATE
// ═══════════════════════════════════════════════════

export interface IdeaBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  r: number;
  color: string;
  alpha: number;
  phase: 'flying' | 'entering' | 'inside' | 'gone';
  age: number;
}

export interface CodeFragment {
  x: number;
  y: number;
  vy: number;
  vx: number;
  text: string;
  alpha: number;
  rotation: number;
  scale: number;
  age: number;
}

export interface SmallAI {
  x: number;
  y: number;
  bobPhase: number;
  armAngle: number;
  mouthOpen: number;
  outputText: string;
  outputAlpha: number;
  struggling: boolean;
  struggleIntensity: number;
}

export interface SceneState {
  time: number;
  drumAngle: number;
  drumSpeed: number;
  ideas: IdeaBall[];
  codeFragments: CodeFragment[];
  smallAI: SmallAI;
  smoke: SmokeParticle[];
  grinding: boolean;
  grindPhase: number;
  haloGlow: number;
  ritualBells: number;
}

/** What the user is currently touching / dragging */
export type HitTarget =
  | { kind: 'drum' }
  | { kind: 'smallai' }
  | { kind: 'idea'; idea: IdeaBall }
  | { kind: 'codefrag'; frag: CodeFragment }
  | { kind: 'hopper' }
  | { kind: 'none' };

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  age: number;
}

// ═══════════════════════════════════════════════════
//  COLORS (ligne-clair flat palette)
// ═══════════════════════════════════════════════════

const C = {
  sky:        '#e8e4d8',
  ground:     '#c8bfa8',
  concrete:   '#8a8878',
  concreteLt: '#a8a494',
  concreteDk: '#6a6860',
  rust:       '#b8623a',
  rustLt:     '#d07848',
  metal:      '#7a7a82',
  metalLt:    '#9a9aa0',
  divine:     '#e8c840',
  divineLt:   '#f4e080',
  saffron:    '#e06030',
  marigold:   '#e8a020',
  teal:       '#2898a0',
  cream:      '#f8f4e8',
  ink:        '#1a1a1a',
  slum:       '#8a7860',
  pink:       '#e0a0a0',
  blue:       '#4080c0',
  green:      '#60a848',
  paper:      '#f0ece0',
};

const IDEA_COLORS = ['#e8c840', '#e0a0a0', '#4080c0', '#60a848', '#e06030', '#2898a0', '#c878d0'];

// ═══════════════════════════════════════════════════
//  SCENE RENDERER
// ═══════════════════════════════════════════════════

export class BetonmolenScene {
  private lc: LigneClairRenderer;
  private w: number;
  private h: number;
  private state: SceneState;

  constructor(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.lc = new LigneClairRenderer(ctx);
    this.w = w;
    this.h = h;
    this.state = {
      time: 0,
      drumAngle: 0,
      drumSpeed: 0.005,
      ideas: [],
      codeFragments: [],
      smallAI: {
        x: w * 0.78,
        y: h * 0.72,
        bobPhase: 0,
        armAngle: 0,
        mouthOpen: 0,
        outputText: '',
        outputAlpha: 0,
        struggling: false,
        struggleIntensity: 0,
      },
      smoke: [],
      grinding: false,
      grindPhase: 0,
      haloGlow: 0,
      ritualBells: 0,
    };
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.state.smallAI.x = w * 0.78;
    this.state.smallAI.y = h * 0.72;
  }

  // ═══════════════════════════════════════════════════
  //  HIT TESTING & POINTER INTERACTION
  // ═══════════════════════════════════════════════════

  /** Returns the interactive element under (x, y) in scene coords */
  hitTest(x: number, y: number): HitTarget {
    const s = this.state;
    const groundY = this.h * 0.78;
    const mixerCX = this.w * 0.38;
    const mixerCY = groundY - 120;

    // Check ideas first (top-most, small targets)
    for (const idea of s.ideas) {
      if (idea.phase !== 'flying') continue;
      if (Math.hypot(x - idea.x, y - idea.y) < idea.r + 8) {
        return { kind: 'idea', idea };
      }
    }

    // Code fragments
    for (const frag of s.codeFragments) {
      if (frag.alpha < 0.2) continue;
      if (Math.abs(x - frag.x) < 65 && Math.abs(y - frag.y) < 12) {
        return { kind: 'codefrag', frag };
      }
    }

    // Small AI (30px radius around head)
    const ai = s.smallAI;
    const aiBobY = Math.sin(ai.bobPhase) * 3;
    if (Math.hypot(x - ai.x, y - (ai.y + aiBobY - 30)) < 35) {
      return { kind: 'smallai' };
    }

    // Drum (ellipse hit test)
    const dx = (x - mixerCX) / 70;
    const dy = (y - mixerCY) / 60;
    if (dx * dx + dy * dy < 1) {
      return { kind: 'drum' };
    }

    // Hopper (trapezoid area above drum)
    const hopperY = mixerCY - 55 - 15;
    if (x > mixerCX - 38 && x < mixerCX + 38 && y > hopperY - 32 && y < hopperY + 8) {
      return { kind: 'hopper' };
    }

    return { kind: 'none' };
  }

  /** Poke the small AI — it reacts */
  pokeSmallAI(): void {
    const ai = this.state.smallAI;
    ai.mouthOpen = 0.6;
    ai.armAngle = 0.7;
    ai.outputText = ['eep!', 'hey!', '😳', 'no poke!', 'busy!', 'ow!'][
      Math.floor(Math.random() * 6)
    ];
    ai.outputAlpha = 1.2;
    ai.bobPhase += 2; // jump
  }

  /** Spin the drum manually (delta from drag) */
  spinDrum(deltaX: number): void {
    this.state.drumAngle += deltaX * 0.01;
    this.state.drumSpeed = Math.min(0.08, Math.abs(deltaX * 0.002));
    // Emit a few sparks
    if (Math.abs(deltaX) > 5) {
      this.state.smoke.push({
        x: this.w * 0.38 + (Math.random() - 0.5) * 40,
        y: this.h * 0.78 - 120 - 30,
        vx: (Math.random() - 0.5) * 2,
        vy: -1.5 - Math.random(),
        r: 3 + Math.random() * 5,
        alpha: 0.25,
        age: 0,
      });
    }
  }

  /** Move an idea ball to a new position (user is dragging it) */
  moveIdea(idea: IdeaBall, x: number, y: number): void {
    idea.vx = (x - idea.x) * 0.3;
    idea.vy = (y - idea.y) * 0.3;
    idea.x = x;
    idea.y = y;
  }

  /** Fling an idea ball (on release) */
  flingIdea(idea: IdeaBall, vx: number, vy: number): void {
    idea.vx = vx * 0.15;
    idea.vy = vy * 0.15;
  }

  /** Tap on the hopper — shake it and maybe spawn a random particle */
  tapHopper(): void {
    this.state.grindPhase += 3;
    const hopperX = this.w * 0.38;
    const hopperY = this.h * 0.78 - 120 - 55 - 15;
    for (let i = 0; i < 4; i++) {
      this.state.smoke.push({
        x: hopperX + (Math.random() - 0.5) * 30,
        y: hopperY,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -2 - Math.random() * 2,
        r: 4 + Math.random() * 6,
        alpha: 0.2,
        age: 0,
      });
    }
  }

  /** Let the drum gradually return to idle speed */
  releaseDrum(): void {
    // Drum speed will decay in update() naturally via the grinding check
    if (!this.state.grinding) {
      this.state.drumSpeed = Math.max(0.005, this.state.drumSpeed * 0.95);
    }
  }

  /** Create a free-floating idea ball at a position (for direct canvas interaction) */
  createIdeaAt(text: string, x: number, y: number): IdeaBall {
    const idea: IdeaBall = {
      x, y,
      vx: 0, vy: 0,
      text: text.slice(0, 12),
      r: 18 + Math.random() * 8,
      color: IDEA_COLORS[Math.floor(Math.random() * IDEA_COLORS.length)],
      alpha: 1,
      phase: 'flying',
      age: 0,
    };
    this.state.ideas.push(idea);
    return idea;
  }

  throwIdea(text: string): void {
    const s = this.state;
    // Create a ball that arcs toward the mixer hopper
    const hopperX = this.w * 0.38;
    const hopperY = this.h * 0.22;
    const startX = this.w * 0.5;
    const startY = this.h * 0.92;

    s.ideas.push({
      x: startX,
      y: startY,
      vx: (hopperX - startX) / 60,
      vy: -12 - Math.random() * 3,
      text: text.slice(0, 12),
      r: 18 + Math.random() * 8,
      color: IDEA_COLORS[Math.floor(Math.random() * IDEA_COLORS.length)],
      alpha: 1,
      phase: 'flying',
      age: 0,
    });

    // Start grinding after a delay
    setTimeout(() => {
      s.grinding = true;
      s.drumSpeed = 0.04;
      s.haloGlow = 1;
      // Make small AI struggle
      s.smallAI.struggling = true;
      s.smallAI.struggleIntensity = 1;
    }, 1200);
  }

  emitCode(text: string): void {
    const s = this.state;
    const spoutX = this.w * 0.55;
    const spoutY = this.h * 0.58;

    // Emit several code fragments
    const lines = text.split('\n').filter(l => l.trim());
    for (let i = 0; i < Math.min(lines.length, 6); i++) {
      setTimeout(() => {
        s.codeFragments.push({
          x: spoutX + Math.random() * 20 - 10,
          y: spoutY + i * 14,
          vy: 0.3 + Math.random() * 0.5,
          vx: 1.5 + Math.random() * 2,
          text: lines[i].trim().slice(0, 30),
          alpha: 1,
          rotation: (Math.random() - 0.5) * 0.15,
          scale: 0.8 + Math.random() * 0.4,
          age: 0,
        });
      }, i * 200);
    }

    // Small AI produces a funny fake version
    setTimeout(() => {
      const ai = s.smallAI;
      ai.outputText = this.fakeOutput(text);
      ai.outputAlpha = 1;
      ai.struggling = false;
      ai.struggleIntensity = 0;
    }, lines.length * 200 + 500);

    // Slow down the drum
    setTimeout(() => {
      s.grinding = false;
      s.drumSpeed = 0.005;
      s.haloGlow = 0;
    }, 2000);
  }

  private fakeOutput(real: string): string {
    // Child-AI produces ridiculous imitation
    const fakes = [
      'const x = "umm...";\nconsole.log(??)',
      'funcion doThing() {\n  rreturn maybe?\n}',
      'type Thingy = any & all;',
      'if (true) { win(); }\nelse { also_win(); }',
      'class SmolAI extends Error {}',
      '// i tried my best\nlet answer = 42ish;',
      'import { magic } from "nowhere";\nmagic(🪄);',
      'const arr = [1, 2, undefined, "fish"];\narr.sort(vibes);',
    ];
    return fakes[Math.floor(Math.random() * fakes.length)];
  }

  update(dt: number): void {
    const s = this.state;
    s.time += dt;

    // Drum rotation
    s.drumAngle += s.drumSpeed;

    // Drum speed decay toward idle when not grinding
    if (!s.grinding && s.drumSpeed > 0.006) {
      s.drumSpeed *= 0.98;
      if (s.drumSpeed < 0.006) s.drumSpeed = 0.005;
    }

    // Halo glow pulse
    if (s.haloGlow > 0 && !s.grinding) {
      s.haloGlow = Math.max(0, s.haloGlow - 0.01);
    }
    s.ritualBells = Math.sin(s.time * 3) * s.haloGlow;

    // Grind shake
    if (s.grinding) {
      s.grindPhase += 0.2;
    } else {
      s.grindPhase *= 0.95;
    }

    // Update ideas
    for (const idea of s.ideas) {
      idea.age++;
      if (idea.phase === 'flying') {
        idea.x += idea.vx;
        idea.vy += 0.25; // gravity
        idea.y += idea.vy;
        // Check if near hopper
        const hopperX = this.w * 0.38;
        const hopperY = this.h * 0.28;
        if (Math.hypot(idea.x - hopperX, idea.y - hopperY) < 40) {
          idea.phase = 'entering';
        }
      } else if (idea.phase === 'entering') {
        idea.alpha -= 0.03;
        idea.r *= 0.97;
        const hopperX = this.w * 0.38;
        const hopperY = this.h * 0.32;
        idea.x += (hopperX - idea.x) * 0.1;
        idea.y += (hopperY - idea.y) * 0.1;
        if (idea.alpha <= 0) idea.phase = 'gone';
      }
    }
    s.ideas = s.ideas.filter(i => i.phase !== 'gone');

    // Update code fragments
    for (const frag of s.codeFragments) {
      frag.age++;
      frag.x += frag.vx;
      frag.y += frag.vy;
      frag.vy += 0.02;
      frag.alpha -= 0.005;
      frag.rotation += 0.002;
    }
    s.codeFragments = s.codeFragments.filter(f => f.alpha > 0);

    // Smoke from the mixer
    if (s.grinding && Math.random() < 0.3) {
      const smokeX = this.w * 0.38 + (Math.random() - 0.5) * 30;
      s.smoke.push({
        x: smokeX,
        y: this.h * 0.2,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.8 - Math.random() * 1.2,
        r: 5 + Math.random() * 10,
        alpha: 0.3,
        age: 0,
      });
    }
    for (const p of s.smoke) {
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.2;
      p.alpha -= 0.004;
      p.age++;
    }
    s.smoke = s.smoke.filter(p => p.alpha > 0);

    // Small AI bobbing & struggling
    const ai = s.smallAI;
    ai.bobPhase += 0.05;
    if (ai.struggling) {
      ai.armAngle = Math.sin(s.time * 8) * 0.5;
      ai.mouthOpen = 0.3 + Math.sin(s.time * 6) * 0.2;
      ai.struggleIntensity = Math.max(0, ai.struggleIntensity - 0.003);
    } else {
      ai.armAngle *= 0.95;
      ai.mouthOpen *= 0.95;
    }
    if (ai.outputAlpha > 0) {
      ai.outputAlpha -= 0.005;
    }
  }

  render(): void {
    const lc = this.lc;
    const s = this.state;
    const cx = this.lc.raw();
    const W = this.w;
    const H = this.h;

    // ── Background ──
    lc.clear(C.sky);

    // Horizon line
    const groundY = H * 0.78;
    lc.filledPath([
      { x: 0, y: groundY },
      { x: W, y: groundY },
      { x: W, y: H },
      { x: 0, y: H },
    ], C.ground);
    lc.line({ x: 0, y: groundY }, { x: W, y: groundY }, C.ink);

    // Subtle ground texture (few thin lines)
    lc.shadeLines(0, groundY, W, H - groundY, 0.05, 18, '#8a7860', 0.08);

    // ── Distant slum buildings (background texture) ──
    this.drawSlumSkyline(groundY);

    // ── Ritual elements — marigold garlands + incense ──
    this.drawRitualElements(s, groundY);

    // ── Smoke ──
    for (const p of s.smoke) {
      cx.save();
      cx.globalAlpha = p.alpha;
      lc.circle(p.x, p.y, p.r, '#d8d4c8', '#b8b4a8');
      cx.restore();
    }

    // ── THE BIG BETONMOLEN ──
    this.drawBetonmolen(s, groundY);

    // ── Flying ideas ──
    for (const idea of s.ideas) {
      if (idea.alpha <= 0) continue;
      cx.save();
      cx.globalAlpha = idea.alpha;
      lc.circle(idea.x, idea.y, idea.r, idea.color);
      lc.text(idea.text, idea.x, idea.y, 9, C.ink, 'center');
      // Sparkle trail
      if (idea.phase === 'flying') {
        for (let i = 0; i < 3; i++) {
          const sx = idea.x - idea.vx * (i + 1) * 3 + (Math.random() - 0.5) * 8;
          const sy = idea.y - idea.vy * (i + 1) * 2 + (Math.random() - 0.5) * 8;
          lc.circle(sx, sy, 2 + Math.random() * 3, C.divineLt, 'transparent');
        }
      }
      cx.restore();
    }

    // ── Code fragments coming out ──
    for (const frag of s.codeFragments) {
      cx.save();
      cx.globalAlpha = frag.alpha;
      cx.translate(frag.x, frag.y);
      cx.rotate(frag.rotation);
      cx.scale(frag.scale, frag.scale);
      // Paper slip
      lc.roundRect(-60, -8, 120, 16, 2, C.paper);
      lc.text(frag.text, 0, 0, 8, '#2a6030', 'center', "'Fira Code', monospace");
      cx.restore();
    }

    // ── THE SMALL AI ──
    this.drawSmallAI(s, groundY);

    // ── Halo & divine glow ──
    if (s.haloGlow > 0) {
      this.drawDivineGlow(s);
    }
  }

  // ─── BETONMOLEN (concrete mixer) ─────────────────────

  private drawBetonmolen(s: SceneState, groundY: number): void {
    const lc = this.lc;
    const cx = lc.raw();
    const W = this.w;

    const mixerCX = W * 0.38;
    const mixerCY = groundY - 120;

    // Shake when grinding
    const shakeX = s.grinding ? Math.sin(s.grindPhase) * 2 : 0;
    const shakeY = s.grinding ? Math.cos(s.grindPhase * 1.3) * 1.5 : 0;

    cx.save();
    cx.translate(shakeX, shakeY);

    // ── Base / frame (industrial, rusty) ──
    // Legs — angled steel
    const legLX = mixerCX - 55;
    const legRX = mixerCX + 55;
    const legTop = mixerCY + 50;
    const legBot = groundY;

    lc.filledPath([
      { x: legLX, y: legBot },
      { x: legLX + 8, y: legBot },
      { x: mixerCX - 20, y: legTop },
      { x: mixerCX - 28, y: legTop },
    ], C.metal);
    lc.filledPath([
      { x: legRX, y: legBot },
      { x: legRX - 8, y: legBot },
      { x: mixerCX + 20, y: legTop },
      { x: mixerCX + 28, y: legTop },
    ], C.metal);

    // Cross brace
    lc.line(
      { x: legLX + 15, y: groundY - 30 },
      { x: legRX - 15, y: groundY - 30 },
      C.ink, 1.2,
    );

    // ── The drum (the divine-industrial vessel) ──
    const drumCY = mixerCY;
    const drumRX = 65;
    const drumRY = 55;

    cx.save();
    cx.translate(mixerCX, drumCY);
    cx.rotate(Math.sin(s.drumAngle * 0.3) * 0.08); // subtle wobble

    // Drum body — tilted ellipsoid
    lc.ellipse(0, 0, drumRX, drumRY, C.concrete);

    // Drum bands — industrial rings
    lc.ellipse(0, 0, drumRX + 2, 12, C.metalLt, C.ink);
    lc.ellipse(0, -20, drumRX - 5, 10, C.metalLt, C.ink);
    lc.ellipse(0, 20, drumRX - 5, 10, C.metalLt, C.ink);

    // Subtle rivets
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      const rx = Math.cos(a) * (drumRX - 3);
      const ry = Math.sin(a) * 10;
      lc.circle(rx, ry, 2, C.metalLt, C.ink);
    }

    // Rust patches (shading lines)
    lc.shadeLines(-30, -25, 25, 20, -0.3, 4, C.rust, 0.15);
    lc.shadeLines(15, 10, 20, 18, 0.4, 4, C.rust, 0.12);

    // Opening / mouth of the drum
    lc.ellipse(0, -drumRY + 8, 30, 14, C.concreteDk, C.ink);

    // ── Rotating vanes inside (visible through opening) ──
    for (let i = 0; i < 4; i++) {
      const va = s.drumAngle + i * Math.PI / 2;
      const vx = Math.cos(va) * 22;
      const vy = -drumRY + 8 + Math.sin(va) * 8;
      lc.line({ x: 0, y: -drumRY + 8 }, { x: vx, y: vy }, C.concreteDk, 1.2);
    }

    // ── Divine decorations (multi-armed mandala pattern on drum) ──
    cx.save();
    cx.globalAlpha = 0.25 + s.haloGlow * 0.3;
    for (let i = 0; i < 8; i++) {
      const a = s.drumAngle * 0.5 + i * Math.PI / 4;
      const ax = Math.cos(a) * 40;
      const ay = Math.sin(a) * 20;
      lc.circle(ax, ay, 4, C.divine, 'transparent');
    }
    // Om symbol suggestion (just a circle with a dot — abstract)
    lc.circle(0, 5, 8, 'transparent', C.divine);
    lc.circle(0, 5, 2, C.divine, 'transparent');
    cx.restore();

    cx.restore(); // drum rotation

    // ── Hopper (funnel on top) ──
    const hopperY = drumCY - drumRY - 15;
    lc.filledPath([
      { x: mixerCX - 35, y: hopperY - 30 },
      { x: mixerCX + 35, y: hopperY - 30 },
      { x: mixerCX + 18, y: hopperY + 5 },
      { x: mixerCX - 18, y: hopperY + 5 },
    ], C.concreteLt);
    // Hopper shading
    lc.shadeLines(mixerCX - 30, hopperY - 28, 60, 30, 0.2, 5, C.ink, 0.08);

    // ── Spout (output chute) ──
    const spoutStart = { x: mixerCX + drumRX - 10, y: drumCY + 15 };
    const spoutEnd = { x: mixerCX + drumRX + 40, y: drumCY + 40 };
    lc.filledPath([
      spoutStart,
      { x: spoutStart.x + 5, y: spoutStart.y - 8 },
      { x: spoutEnd.x + 5, y: spoutEnd.y - 8 },
      spoutEnd,
    ], C.metalLt);

    // ── Motor housing (side) ──
    const motorX = mixerCX - drumRX - 20;
    const motorY = drumCY + 10;
    lc.roundRect(motorX, motorY, 30, 25, 3, C.metal);
    lc.shadeLines(motorX + 2, motorY + 2, 26, 21, 0, 4, C.ink, 0.1);
    // Belt to drum
    lc.line({ x: motorX + 30, y: motorY + 12 }, { x: mixerCX - drumRX + 5, y: drumCY }, C.ink, 1);

    // ── Dripping concrete ──
    if (s.grinding) {
      for (let i = 0; i < 3; i++) {
        const dx = spoutEnd.x + Math.random() * 10;
        const dy = spoutEnd.y + Math.sin(s.time * 4 + i) * 5;
        lc.circle(dx, dy, 3, C.concrete, C.ink);
      }
    }

    cx.restore(); // shake
  }

  // ─── SMALL AI (child imitating the big machine) ──────

  private drawSmallAI(s: SceneState, groundY: number): void {
    const lc = this.lc;
    const cx = lc.raw();
    const ai = s.smallAI;

    const bobY = Math.sin(ai.bobPhase) * 3;
    const x = ai.x;
    const y = ai.y + bobY;

    cx.save();
    if (ai.struggling) {
      cx.translate(Math.sin(s.time * 12) * ai.struggleIntensity * 3, 0);
    }

    // ── Tiny "mixer" the small AI is operating ──
    // It's a comically small tin can with a crank
    const canX = x - 30;
    const canY = y - 18;

    // Tin can body
    lc.roundRect(canX, canY, 24, 18, 3, '#d0ccc0');
    lc.shadeLines(canX + 1, canY + 1, 22, 16, 0.3, 3, C.ink, 0.12);
    // Label on can
    lc.text('AI', canX + 12, canY + 9, 7, C.rust, 'center');
    // Crank handle
    const crankAngle = s.drumAngle * 3;
    const crankX = canX + 24;
    const crankY = canY + 9;
    const handleX = crankX + Math.cos(crankAngle) * 10;
    const handleY = crankY + Math.sin(crankAngle) * 6;
    lc.line({ x: crankX, y: crankY }, { x: handleX, y: handleY }, C.ink);
    lc.circle(handleX, handleY, 3, C.metalLt);

    // ── Small AI body (cute robot-child) ──
    // Head
    const headX = x;
    const headY = y - 40;
    lc.roundRect(headX - 12, headY - 12, 24, 22, 6, C.cream);
    // Eyes (worried/concentrating)
    const eyeOffset = ai.struggling ? Math.sin(s.time * 8) * 2 : 0;
    lc.circle(headX - 5 + eyeOffset, headY - 2, 3, '#1a1a1a');
    lc.circle(headX + 5 + eyeOffset, headY - 2, 3, '#1a1a1a');
    // Pupils (tiny white dots)
    lc.circle(headX - 4 + eyeOffset, headY - 3, 1, '#fff', 'transparent');
    lc.circle(headX + 6 + eyeOffset, headY - 3, 1, '#fff', 'transparent');
    // Mouth
    if (ai.mouthOpen > 0.1) {
      lc.ellipse(headX, headY + 5, 4, ai.mouthOpen * 6, '#ff9090', C.ink);
    } else {
      lc.line({ x: headX - 3, y: headY + 5 }, { x: headX + 3, y: headY + 5 }, C.ink, 1);
    }
    // Antenna
    lc.line({ x: headX, y: headY - 12 }, { x: headX, y: headY - 20 }, C.ink);
    lc.circle(headX, headY - 20, 3, C.marigold);

    // Body (small boxy)
    lc.roundRect(x - 10, y - 20, 20, 22, 4, C.metalLt);
    // Heart/chest light
    lc.circle(x, y - 12, 3, ai.struggling ? '#ff4040' : '#40ff40', C.ink);

    // Arms
    cx.save();
    cx.translate(x - 10, y - 15);
    cx.rotate(-0.3 + ai.armAngle);
    lc.line({ x: 0, y: 0 }, { x: -15, y: 8 }, C.ink, 1.2);
    lc.circle(-15, 8, 3, C.cream);
    cx.restore();

    cx.save();
    cx.translate(x + 10, y - 15);
    cx.rotate(0.3 - ai.armAngle);
    lc.line({ x: 0, y: 0 }, { x: 15, y: 8 }, C.ink, 1.2);
    lc.circle(15, 8, 3, C.cream);
    cx.restore();

    // Legs
    lc.line({ x: x - 6, y: y + 2 }, { x: x - 8, y: y + 14 }, C.ink, 1.2);
    lc.line({ x: x + 6, y: y + 2 }, { x: x + 8, y: y + 14 }, C.ink, 1.2);
    // Feet
    lc.roundRect(x - 12, y + 12, 8, 5, 2, C.metal);
    lc.roundRect(x + 4, y + 12, 8, 5, 2, C.metal);

    // ── Speech bubble / output ──
    if (ai.outputAlpha > 0.01) {
      cx.save();
      cx.globalAlpha = Math.min(1, ai.outputAlpha);
      const lines = ai.outputText.split('\n');
      const bw = 130;
      const bh = 16 + lines.length * 12;
      const bx = x + 20;
      const by = y - 60 - bh;
      lc.speechBubble(bx, by, bw, bh, x + 5, y - 42, '#fff8f0', '', 8);
      // Render each line of fake code
      for (let i = 0; i < lines.length; i++) {
        lc.text(lines[i], bx + 6, by + 12 + i * 12, 8, '#cc4444', 'left', "'Fira Code', monospace");
      }
      // Crossed-out / error feel
      if (lines.length > 1) {
        lc.line(
          { x: bx + 4, y: by + 8 },
          { x: bx + bw - 4, y: by + bh - 4 },
          '#ff0000', 0.5,
        );
      }
      cx.restore();
    }

    // Struggling sweat drops
    if (ai.struggling) {
      const sweatPhase = s.time * 5;
      lc.circle(
        headX + 14, headY - 5 + Math.sin(sweatPhase) * 3,
        2.5, '#80c0ff', '#4090cc',
      );
      if (ai.struggleIntensity > 0.5) {
        lc.circle(
          headX - 14, headY + Math.cos(sweatPhase + 1) * 3,
          2, '#80c0ff', '#4090cc',
        );
      }
    }

    cx.restore();
  }

  // ─── SLUM SKYLINE (background) ───────────────────────

  private drawSlumSkyline(groundY: number): void {
    const lc = this.lc;
    const W = this.w;

    // Simple block shapes suggesting ramshackle buildings
    const buildings = [
      { x: 0.02, w: 0.06, h: 35 },
      { x: 0.09, w: 0.04, h: 50 },
      { x: 0.14, w: 0.07, h: 30 },
      { x: 0.7, w: 0.05, h: 45 },
      { x: 0.76, w: 0.08, h: 55 },
      { x: 0.85, w: 0.04, h: 38 },
      { x: 0.9, w: 0.06, h: 42 },
    ];

    for (const b of buildings) {
      const bx = W * b.x;
      const bw = W * b.w;
      const by = groundY - b.h;
      lc.filledPath([
        { x: bx, y: groundY },
        { x: bx, y: by },
        { x: bx + bw, y: by },
        { x: bx + bw, y: groundY },
      ], C.slum, '#9a8a70');
      // Windows (tiny rectangles)
      for (let wy = by + 6; wy < groundY - 8; wy += 10) {
        for (let wx = bx + 4; wx < bx + bw - 6; wx += 8) {
          lc.filledPath([
            { x: wx, y: wy },
            { x: wx + 4, y: wy },
            { x: wx + 4, y: wy + 5 },
            { x: wx, y: wy + 5 },
          ], Math.random() > 0.5 ? '#e8d880' : C.slum, '#9a8a70');
        }
      }
    }
  }

  // ─── RITUAL ELEMENTS ─────────────────────────────────

  private drawRitualElements(s: SceneState, groundY: number): void {
    const lc = this.lc;
    const cx = lc.raw();
    const mixerCX = this.w * 0.38;

    // Marigold garlands draped around the mixer
    const garlandY = groundY - 145;
    cx.save();
    cx.globalAlpha = 0.7;
    for (let i = 0; i < 12; i++) {
      const gx = mixerCX - 50 + i * 9;
      const gy = garlandY + Math.sin(i * 0.7 + s.time * 0.5) * 5;
      lc.circle(gx, gy, 3.5, C.marigold, C.saffron);
    }
    cx.restore();

    // Incense stick
    const incenseX = mixerCX - 85;
    const incenseY = groundY;
    lc.line({ x: incenseX, y: incenseY }, { x: incenseX, y: incenseY - 30 }, '#8a6040', 1);
    // Incense smoke
    if (s.time > 0) {
      cx.save();
      cx.globalAlpha = 0.2;
      for (let i = 0; i < 5; i++) {
        const sy = incenseY - 32 - i * 8;
        const sx = incenseX + Math.sin(s.time * 2 + i * 1.2) * (3 + i * 2);
        lc.circle(sx, sy, 3 + i, '#c8c0b0', 'transparent');
      }
      cx.restore();
    }

    // Small oil lamp (diya) at base
    const diyaX = mixerCX + 75;
    const diyaY = groundY - 3;
    lc.ellipse(diyaX, diyaY, 8, 4, C.rustLt, C.ink);
    // Flame
    const flameFlicker = Math.sin(s.time * 8) * 2;
    cx.save();
    cx.globalAlpha = 0.8;
    lc.filledPath([
      { x: diyaX - 2, y: diyaY - 4 },
      { x: diyaX, y: diyaY - 14 + flameFlicker },
      { x: diyaX + 2, y: diyaY - 4 },
    ], '#ffa030', '#ff6000');
    lc.circle(diyaX, diyaY - 10 + flameFlicker, 3, '#ffe080', 'transparent');
    cx.restore();

    // Small offerings (coconut, banana)
    lc.circle(mixerCX + 60, groundY - 5, 6, '#8a6840', C.ink);
    lc.ellipse(mixerCX + 48, groundY - 4, 8, 3, '#e8d040', C.ink, 0.2);
  }

  // ─── DIVINE GLOW ─────────────────────────────────────

  private drawDivineGlow(s: SceneState): void {
    const cx = this.lc.raw();
    const mixerCX = this.w * 0.38;
    const mixerCY = this.h * 0.78 - 120;

    cx.save();
    cx.globalAlpha = s.haloGlow * 0.25;

    // Radiating golden mandala
    for (let ring = 0; ring < 3; ring++) {
      const r = 80 + ring * 30;
      cx.beginPath();
      cx.arc(mixerCX, mixerCY, r, 0, Math.PI * 2);
      cx.strokeStyle = C.divine;
      cx.lineWidth = 0.8;
      cx.stroke();
    }

    // Radiating lines
    for (let i = 0; i < 16; i++) {
      const a = s.drumAngle * 0.3 + i * Math.PI / 8;
      const inner = 70;
      const outer = 140;
      cx.beginPath();
      cx.moveTo(mixerCX + Math.cos(a) * inner, mixerCY + Math.sin(a) * inner);
      cx.lineTo(mixerCX + Math.cos(a) * outer, mixerCY + Math.sin(a) * outer);
      cx.strokeStyle = C.divine;
      cx.lineWidth = 0.5;
      cx.stroke();
    }

    // Bell indicator
    if (s.ritualBells > 0.3) {
      this.lc.text('🔔', mixerCX + 90, mixerCY - 60, 16, C.divine, 'center');
    }

    cx.restore();
  }
}
