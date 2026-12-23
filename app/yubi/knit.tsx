import s from "./yubi.module.css";

const CELL = 10;
const TREE = ["....x....", "...xxx...", "...xxx...", "..xxxxx..", "..xxxxx..", ".xxxxxxx.", ".xxxxxxx.", "xxxxxxxxx", "....x...."];
const KEY = ["..xxxxx..", ".xx...xx.", ".xx...xx.", "..xxxxx..", "....x....", "....x....", "....xxx..", "....x....", "....xxxx."];
const COLS = 24;
const ROWS = 17;

// One knit stitch: two slanted arms that meet in a V.
function stitch(col: number, row: number) {
  const x = col * CELL;
  const y = row * CELL;
  const h = CELL / 2;
  return `M${x + 0.5} ${y}l${h - 0.5} 4.5v5.6l${-h + 0.5} -4.5zM${x + CELL - 0.5} ${y}l${-h + 0.5} 4.5v5.6l${h - 0.5} -4.5z`;
}

function motif(rows: string[], left: number) {
  return rows.flatMap((row, y) => [...row].map((c, x) => (c === "x" ? stitch(x + left, y + 4) : ""))).join("");
}

const all = Array.from({ length: ROWS * COLS }, (_, i) => stitch(i % COLS, Math.floor(i / COLS))).join("");
const edging = Array.from({ length: COLS }, (_, x) =>
  (x % 2 ? [0, 16] : [1, 15]).map((y) => stitch(x, y)).join(""),
).join("");

export function KnitBand() {
  return (
    <svg className={s.knit} height={ROWS * CELL} width="100%" aria-hidden="true">
      <defs>
        <pattern id="yubi-knit" width={COLS * CELL} height={ROWS * CELL} patternUnits="userSpaceOnUse">
          <rect width={COLS * CELL} height={ROWS * CELL} fill="#7d0f20" />
          <path d={all} fill="#a5182d" />
          <path d={edging + motif(TREE, 1)} fill="#f4f8f8" />
          <path d={motif(KEY, 14)} fill="#f0bd55" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#yubi-knit)" />
    </svg>
  );
}
