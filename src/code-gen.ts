/**
 * code-gen.ts — Generates toy TypeScript programs from idea keywords
 * These are cute, whimsical little programs that "come out" of the mixer
 */

interface ToyProgram {
  title: string;
  code: string;
}

const TEMPLATES: Array<(idea: string) => ToyProgram> = [
  (idea) => ({
    title: `${idea}-counter.ts`,
    code: `// Counts how many ${idea}s exist in the universe
interface ${capitalize(idea)}Counter {
  count: number;
  dimension: string;
  sparkleLevel: number;
}

function count${capitalize(idea)}s(): ${capitalize(idea)}Counter {
  const base = Math.floor(Math.random() * 1000);
  return {
    count: base * 42,
    dimension: "the ${idea} dimension",
    sparkleLevel: base % 7,
  };
}

const result = count${capitalize(idea)}s();
console.log(\`Found \${result.count} ${idea}s!\`);
console.log(\`Sparkle level: \${"✨".repeat(result.sparkleLevel)}\`);`,
  }),

  (idea) => ({
    title: `tiny-${idea}-factory.ts`,
    code: `// A tiny factory that produces ${idea}s
type Quality = "divine" | "handmade" | "rustic" | "cosmic";

class ${capitalize(idea)}Factory {
  private produced = 0;

  make(quality: Quality = "handmade"): string {
    this.produced++;
    const emoji = quality === "divine" ? "🕉️"
      : quality === "cosmic" ? "🌌"
      : quality === "rustic" ? "🏚️" : "🔨";
    return \`\${emoji} ${capitalize(idea)} #\${this.produced} [\${quality}]\`;
  }

  stats(): void {
    console.log(\`Factory output: \${this.produced} ${idea}s\`);
  }
}

const factory = new ${capitalize(idea)}Factory();
for (let i = 0; i < 5; i++) {
  console.log(factory.make());
}`,
  }),

  (idea) => ({
    title: `${idea}-oracle.ts`,
    code: `// An oracle that reveals truths about ${idea}
const wisdoms: ReadonlyArray<string> = [
  "The ${idea} is both particle and wave",
  "In the beginning there was ${idea}",
  "Every ${idea} contains a smaller ${idea}",
  "${capitalize(idea)} is just spicy mathematics",
  "The betonmolen has spoken: ${idea} is ready",
];

function consult(): string {
  const i = Math.floor(Math.random() * wisdoms.length);
  return \`🔮 \${wisdoms[i]}\`;
}

// The oracle speaks three times
for (let round = 1; round <= 3; round++) {
  console.log(\`Round \${round}: \${consult()}\`);
}`,
  }),

  (idea) => ({
    title: `animate-${idea}.ts`,
    code: `// Animates a ${idea} across the screen
interface Sprite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
}

function create${capitalize(idea)}Sprite(): Sprite {
  return {
    x: 0, y: 0,
    vx: 2 + Math.random() * 3,
    vy: -1 + Math.random() * 2,
    symbol: "${idea.charAt(0).toUpperCase()}",
  };
}

function tick(s: Sprite): Sprite {
  return {
    ...s,
    x: s.x + s.vx,
    y: s.y + s.vy,
    vy: s.vy + 0.1, // gravity!
  };
}

let sprite = create${capitalize(idea)}Sprite();
for (let f = 0; f < 10; f++) {
  sprite = tick(sprite);
  console.log(\`[\${f}] \${sprite.symbol} @ (\${sprite.x.toFixed(1)}, \${sprite.y.toFixed(1)})\`);
}`,
  }),

  (idea) => ({
    title: `${idea}-song.ts`,
    code: `// Generates a song about ${idea}
type Note = "do" | "re" | "mi" | "fa" | "sol" | "la" | "si";

const melody: Note[] = ["do", "mi", "sol", "la", "sol", "mi", "re", "do"];
const lyrics = "${idea} ".repeat(8).trim().split(" ");

interface SongLine {
  note: Note;
  word: string;
  volume: number;
}

const song: SongLine[] = melody.map((note, i) => ({
  note,
  word: lyrics[i % lyrics.length],
  volume: Math.sin(i * 0.8) * 0.3 + 0.7,
}));

console.log("🎵 The ${capitalize(idea)} Song 🎵");
for (const line of song) {
  const bar = "█".repeat(Math.round(line.volume * 10));
  console.log(\`  ♪ \${line.note.padEnd(3)} | \${line.word.padEnd(12)} | \${bar}\`);
}`,
  }),

  (idea) => ({
    title: `${idea}-garden.ts`,
    code: `// A garden where ${idea}s grow
type Season = "spring" | "summer" | "monsoon" | "winter";

interface Plant {
  name: string;
  height: number;
  blooming: boolean;
}

function grow(p: Plant, season: Season): Plant {
  const rate = season === "monsoon" ? 3
    : season === "spring" ? 2
    : season === "summer" ? 1 : 0.2;
  return {
    ...p,
    height: p.height + rate,
    blooming: p.height > 5 && season !== "winter",
  };
}

let plant: Plant = { name: "${idea}-flower", height: 0, blooming: false };
const seasons: Season[] = ["spring", "summer", "monsoon", "winter"];

for (const s of seasons) {
  plant = grow(plant, s);
  const stem = "│".repeat(Math.floor(plant.height));
  const top = plant.blooming ? "🌸" : "🌱";
  console.log(\`\${s.padEnd(8)} \${stem}\${top} h=\${plant.height.toFixed(1)}\`);
}`,
  }),
];

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/[^a-zA-Z0-9]/g, '');
}

export function generateToyProgram(idea: string): ToyProgram {
  const clean = idea.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim() || 'thing';
  const word = clean.split(/\s+/)[0]; // use first word for identifiers
  const template = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
  return template(word);
}

/** Highlight TypeScript syntax with spans for the output panel */
export function highlightTS(code: string): string {
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\/\/.*$/gm, '<span class="comment">$&</span>')
    .replace(/\b(const|let|var|function|class|interface|type|return|for|if|else|import|export|new|readonly|void)\b/g,
      '<span class="keyword">$1</span>')
    .replace(/\b(string|number|boolean|Array|ReadonlyArray)\b/g,
      '<span class="type">$1</span>')
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, '<span class="string">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="number">$1</span>');
}
