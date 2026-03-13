/**
 * ligne-clair.ts — Drawing primitives in ligne-clair style
 * Thin uniform outlines, solid color fills, subtle parallel-line shading
 * Inspired by the clear-line school (no thick strokes, continuous paths)
 */

export interface Vec2 {
  x: number;
  y: number;
}

const LINE_WIDTH = 1.4;         // uniform thin outline
const SHADE_WIDTH = 0.7;        // subtler shading lines

export class LigneClairRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  /** Filled shape with thin outline */
  filledPath(
    points: Vec2[],
    fill: string,
    stroke = '#1a1a1a',
    close = true,
  ): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      c.lineTo(points[i].x, points[i].y);
    }
    if (close) c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = LINE_WIDTH;
    c.stroke();
  }

  /** Smooth bezier-curved filled shape */
  filledCurve(
    segments: Array<{ cp1: Vec2; cp2: Vec2; end: Vec2 }>,
    start: Vec2,
    fill: string,
    stroke = '#1a1a1a',
  ): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(start.x, start.y);
    for (const seg of segments) {
      c.bezierCurveTo(seg.cp1.x, seg.cp1.y, seg.cp2.x, seg.cp2.y, seg.end.x, seg.end.y);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = LINE_WIDTH;
    c.stroke();
  }

  /** Filled circle with outline */
  circle(cx: number, cy: number, r: number, fill: string, stroke = '#1a1a1a'): void {
    const c = this.ctx;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = LINE_WIDTH;
    c.stroke();
  }

  /** Filled ellipse */
  ellipse(cx: number, cy: number, rx: number, ry: number, fill: string, stroke = '#1a1a1a', rot = 0): void {
    const c = this.ctx;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = LINE_WIDTH;
    c.stroke();
  }

  /** Filled rounded rectangle */
  roundRect(x: number, y: number, w: number, h: number, r: number, fill: string, stroke = '#1a1a1a'): void {
    const c = this.ctx;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = LINE_WIDTH;
    c.stroke();
  }

  /** Thin line (outline only) */
  line(from: Vec2, to: Vec2, color = '#1a1a1a', width = LINE_WIDTH): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  /** Parallel shading lines — the "few thin lines" subtle shading */
  shadeLines(
    x: number, y: number, w: number, h: number,
    angle: number, spacing: number, color = '#1a1a1a', alpha = 0.15,
  ): void {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    c.lineWidth = SHADE_WIDTH;
    c.translate(x + w / 2, y + h / 2);
    c.rotate(angle);
    const diag = Math.hypot(w, h);
    for (let offset = -diag / 2; offset < diag / 2; offset += spacing) {
      c.beginPath();
      c.moveTo(-diag / 2, offset);
      c.lineTo(diag / 2, offset);
      c.stroke();
    }
    c.restore();
  }

  /** Curved shading lines following an arc (for cylindrical objects) */
  arcShade(
    cx: number, cy: number,
    r: number,
    startAngle: number, endAngle: number,
    count: number, color = '#1a1a1a', alpha = 0.1,
  ): void {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    c.lineWidth = SHADE_WIDTH;
    const step = (endAngle - startAngle) / (count + 1);
    for (let i = 1; i <= count; i++) {
      const a = startAngle + step * i;
      c.beginPath();
      c.arc(cx, cy, r, a - 0.15, a + 0.15);
      c.stroke();
    }
    c.restore();
  }

  /** Text in ligne-clair style (thin, clean) */
  text(
    str: string, x: number, y: number,
    size: number, color = '#1a1a1a',
    align: CanvasTextAlign = 'left',
    font = 'system-ui, sans-serif',
  ): void {
    const c = this.ctx;
    c.font = `${size}px ${font}`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(str, x, y);
  }

  /** Thin-outlined speech bubble */
  speechBubble(
    x: number, y: number, w: number, h: number,
    tailX: number, tailY: number,
    fill: string, text: string, fontSize = 11,
  ): void {
    const c = this.ctx;
    const r = 8;
    // Bubble body
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = '#1a1a1a';
    c.lineWidth = LINE_WIDTH;
    c.stroke();
    // Tail
    const midX = x + w / 2;
    c.beginPath();
    c.moveTo(midX - 6, y + h);
    c.lineTo(tailX, tailY);
    c.lineTo(midX + 6, y + h);
    c.fillStyle = fill;
    c.fill();
    c.beginPath();
    c.moveTo(midX - 6, y + h - 0.5);
    c.lineTo(tailX, tailY);
    c.lineTo(midX + 6, y + h - 0.5);
    c.strokeStyle = '#1a1a1a';
    c.lineWidth = LINE_WIDTH;
    c.stroke();
    // Text
    this.text(text, x + w / 2, y + h / 2, fontSize, '#1a1a1a', 'center');
  }

  /** Save/restore context */
  save(): void { this.ctx.save(); }
  restore(): void { this.ctx.restore(); }

  /** Clear */
  clear(color: string): void {
    const c = this.ctx;
    c.fillStyle = color;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }

  /** Get raw context for advanced ops */
  raw(): CanvasRenderingContext2D { return this.ctx; }
}
