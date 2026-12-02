/** Soft drifting gold sparkles (pure CSS, deterministic positions, no randomness at render time). */
const SEEDS = Array.from({ length: 22 }, (_, i) => ({
  x: ((i * 37) % 100) + (i % 3),
  y: 35 + ((i * 53) % 60),
  d: 5 + ((i * 7) % 6),
  dl: -((i * 13) % 9),
  dx: ((i % 5) - 2) * 1.2,
}));

export function Dust({ count = 22 }: { count?: number }) {
  return (
    <div className="dust" aria-hidden="true">
      {SEEDS.slice(0, count).map((s, i) => (
        <i key={i} style={{ "--x": `${s.x}%`, "--y": `${s.y}%`, "--d": `${s.d}s`, "--dl": `${s.dl}s`, "--dx": `${s.dx}cqw` } as React.CSSProperties} />
      ))}
    </div>
  );
}
