import { FREE_SPIN_CAP, evaluateLine, scatterAward, type Machine, type SymbolId } from '@/src/games/slots/engine';

export type RtpBreakdown = {
  /** Payline wins, in total bets per paid spin. */
  lines: number;
  /** Vault symbol pays outside free spins. */
  scatter: number;
  /** Everything won during free spins, credited to the paid spin that started them. */
  freeSpins: number;
  total: number;
  /** Chance that a paid spin starts free spins. */
  featureChance: number;
};

/**
 * Exact long-run return of a machine, as a fraction of the total bet.
 *
 * spinGrid draws every cell on its own from the weighted bag, so every payline sees the
 * same symbol odds. One line is enumerated exactly, Vault symbols are counted with a
 * binomial, and free spins (retriggers, the spin cap, the best multiplier kept) are solved
 * as a small Markov chain. The rules mirror evaluateSpin and the free-spin handling in
 * SlotScreen; scripts/test-economy.ts checks this against a long simulation.
 */
export function machineRtp(machine: Machine): RtpBreakdown {
  const totalWeight = machine.symbols.reduce((sum, symbol) => sum + symbol.weight, 0);
  const ids = machine.symbols.map((symbol) => symbol.id);
  const odds = machine.symbols.map((symbol) => symbol.weight / totalWeight);
  const payouts = new Map(machine.symbols.map((symbol) => [symbol.id, symbol.payouts]));

  // Expected multiplier of one line, in line bets. Every line is alike, so the paylines
  // together return exactly this many total bets per spin.
  let lines = 0;
  const line: SymbolId[] = new Array(machine.reels);
  const walk = (reel: number, chance: number) => {
    if (reel === machine.reels) {
      const hit = evaluateLine(line, machine);
      if (hit) lines += chance * (payouts.get(hit.symbol)?.[hit.count as 2 | 3 | 4 | 5] ?? 0);
      return;
    }
    for (let i = 0; i < ids.length; i++) {
      line[reel] = ids[i];
      walk(reel + 1, chance * odds[i]);
    }
  };
  walk(0, 1);

  const cells = machine.reels * machine.rows;
  const scatterWeight = machine.symbols.find((symbol) => symbol.id === 'scatter')?.weight ?? 0;
  const p = scatterWeight / totalWeight;
  const scatterOdds = Array.from({ length: cells + 1 }, (_, count) => choose(cells, count) * p ** count * (1 - p) ** (cells - count));
  const awards = scatterOdds.map((_, count) => scatterAward(count, machine.freeSpinBonus));
  const scatter = scatterOdds.reduce((sum, chance, count) => sum + chance * awards[count].payMult, 0);
  const perSpin = lines + scatter;

  // value[left][m]: expected free-spin winnings, in total bets, with `left` spins to play at
  // multipliers[m]. Wins in free spins, line and Vault pays alike, are multiplied.
  const multipliers = [...new Set([1, ...awards.filter((award) => award.spins > 0).map((award) => award.multiplier)])];
  const slot = (multiplier: number) => multipliers.indexOf(multiplier);
  let value = Array.from({ length: FREE_SPIN_CAP + 1 }, () => multipliers.map(() => 0));
  for (let pass = 0; pass < 10_000; pass++) {
    let change = 0;
    value = value.map((row, left) =>
      row.map((current, index) => {
        if (left === 0) return 0;
        const multiplier = multipliers[index];
        let next = perSpin * multiplier;
        scatterOdds.forEach((chance, count) => {
          const award = awards[count];
          const spinsLeft = award.spins > 0 ? Math.min(FREE_SPIN_CAP, left - 1 + award.spins) : left - 1;
          const kept = award.spins > 0 ? Math.max(multiplier, award.multiplier) : multiplier;
          next += chance * value[spinsLeft][slot(kept)];
        });
        change = Math.max(change, Math.abs(next - current));
        return next;
      }),
    );
    if (change < 1e-12) break;
  }

  let freeSpins = 0;
  let featureChance = 0;
  scatterOdds.forEach((chance, count) => {
    const award = awards[count];
    if (award.spins === 0) return;
    featureChance += chance;
    freeSpins += chance * value[Math.min(FREE_SPIN_CAP, award.spins)][slot(Math.max(1, award.multiplier))];
  });

  return { lines, scatter, freeSpins, total: lines + scatter + freeSpins, featureChance };
}

function choose(n: number, k: number): number {
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return result;
}
