// Keep the original 60 Hz movement, damping and dash distances on every display.
export const STEP = 1 / 60;
export function fixedClock() {
  let remaining = 0;
  return (elapsed, simulate) => {
    // Discard large gaps from sleeping tabs rather than running an entire
    // background match in one frame on resume.
    remaining += Math.min(.25, Math.max(0, elapsed));
    while (remaining + 1e-10 >= STEP) {
      simulate(STEP);
      remaining -= STEP;
    }
  };
}

export const roundDuration = level => 100 + 10 * (Math.max(1, level) - 1);
export const roundReward = score => Math.max(50, Math.floor(score / 2));
export const clearBonus = 400 + 3 * 150;

// All positive first-place ties share the win. An empty scoreboard never clears a level.
export function standings(cats) {
  const ranked = cats.map(({id, name, score}) => ({id, name, score}))
    .sort((a,b) => b.score - a.score || a.id.localeCompare(b.id));
  const winners = ranked.filter(c => c.score > 0 && c.score === ranked[0].score);
  return { ranked, winners };
}
