import { maxBetForLevel } from '@/src/data/economy';
import { buildStrips, type Machine, type Payouts, type SymbolDef, type SymbolId } from '@/src/games/slots/engine';

export const LINES_3: number[][] = [
  [1, 1, 1],
  [0, 0, 0],
  [2, 2, 2],
  [0, 1, 2],
  [2, 1, 0],
];

export const LINES_20: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 0, 0],
  [2, 2, 1, 2, 2],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [1, 0, 1, 0, 1],
  [1, 2, 1, 2, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [0, 2, 1, 2, 0],
];

/**
 * Every machine has its own paytable. Pays are multipliers of the line bet.
 * The long-run return of each machine is checked exactly in scripts/test-economy.ts
 * (94% to 98%), and its volatility label is checked against a long simulation.
 */

/** Cherry Parlor, Low: extra wilds and cherries, so wins land more often and stay modest. */
const PAY_CHERRY: Record<SymbolId, Payouts> = {
  low1: { 3: 8 },
  low2: { 3: 11 },
  low3: { 3: 15 },
  mid1: { 3: 21 },
  mid2: { 3: 29 },
  mid3: { 3: 42 },
  high1: { 3: 66 },
  high2: { 3: 105 },
  wild: { 3: 150 },
  scatter: {},
};

/** Midnight Bells, Medium: the even five-reel room. */
const PAY_MIDNIGHT: Record<SymbolId, Payouts> = {
  low1: { 3: 7, 4: 20, 5: 80 },
  low2: { 3: 7, 4: 26, 5: 90 },
  low3: { 3: 10, 4: 38, 5: 150 },
  mid1: { 3: 16, 4: 60, 5: 280 },
  mid2: { 3: 20, 4: 90, 5: 450 },
  mid3: { 3: 30, 4: 140, 5: 750 },
  high1: { 3: 60, 4: 300, 5: 2000 },
  high2: { 3: 100, 4: 550, 5: 3500 },
  wild: { 3: 175, 4: 900, 5: 5500 },
  scatter: {},
};

/** Neon Nights, Medium: more Vault symbols, so free spins come about every 22 spins. Line pays are lower. */
const PAY_NEON: Record<SymbolId, Payouts> = {
  low1: { 3: 5, 4: 15, 5: 50 },
  low2: { 3: 5, 4: 17, 5: 60 },
  low3: { 3: 7, 4: 24, 5: 100 },
  mid1: { 3: 11, 4: 38, 5: 180 },
  mid2: { 3: 14, 4: 56, 5: 270 },
  mid3: { 3: 21, 4: 90, 5: 450 },
  high1: { 3: 38, 4: 200, 5: 1200 },
  high2: { 3: 60, 4: 340, 5: 2100 },
  wild: { 3: 105, 4: 530, 5: 3400 },
  scatter: {},
};

/** Pharaoh's Chamber, High: free spins pay one multiplier step higher. Small wins are thin. */
const PAY_PHARAOH: Record<SymbolId, Payouts> = {
  low1: { 3: 4, 4: 13, 5: 50 },
  low2: { 3: 4, 4: 16, 5: 65 },
  low3: { 3: 8, 4: 24, 5: 110 },
  mid1: { 3: 11, 4: 55, 5: 320 },
  mid2: { 3: 16, 4: 95, 5: 600 },
  mid3: { 3: 27, 4: 190, 5: 1200 },
  high1: { 3: 80, 4: 950, 5: 6500 },
  high2: { 3: 135, 4: 1500, 5: 10000 },
  wild: { 3: 340, 4: 2700, 5: 20000 },
  scatter: {},
};

/** Dragon Hoard, High: the biggest line pays on the floor, paid for with thin small wins. */
const PAY_DRAGON: Record<SymbolId, Payouts> = {
  low1: { 3: 4, 4: 12, 5: 45 },
  low2: { 3: 4, 4: 14, 5: 55 },
  low3: { 3: 7, 4: 21, 5: 95 },
  mid1: { 3: 10, 4: 47, 5: 290 },
  mid2: { 3: 15, 4: 82, 5: 520 },
  mid3: { 3: 23, 4: 175, 5: 1150 },
  high1: { 3: 115, 4: 1400, 5: 11000 },
  high2: { 3: 175, 4: 2100, 5: 16000 },
  wild: { 3: 350, 4: 3500, 5: 25000 },
  scatter: {},
};

/** Cosmic Well, High: free spins pay two multiplier steps higher. */
const PAY_COSMIC: Record<SymbolId, Payouts> = {
  low1: { 3: 4, 4: 12, 5: 50 },
  low2: { 3: 4, 4: 15, 5: 60 },
  low3: { 3: 6, 4: 22, 5: 95 },
  mid1: { 3: 10, 4: 50, 5: 290 },
  mid2: { 3: 15, 4: 85, 5: 550 },
  mid3: { 3: 24, 4: 170, 5: 1100 },
  high1: { 3: 85, 4: 970, 5: 7000 },
  high2: { 3: 135, 4: 1450, 5: 11000 },
  wild: { 3: 315, 4: 2650, 5: 22000 },
  scatter: {},
};

/** Diamond Salon, High: nearly twice the wilds, and wild lines carry most of the value. */
const PAY_DIAMOND: Record<SymbolId, Payouts> = {
  low1: { 3: 2, 4: 8, 5: 35 },
  low2: { 3: 2, 4: 10, 5: 40 },
  low3: { 3: 4, 4: 15, 5: 65 },
  mid1: { 3: 6, 4: 28, 5: 160 },
  mid2: { 3: 9, 4: 45, 5: 280 },
  mid3: { 3: 15, 4: 90, 5: 570 },
  high1: { 3: 37, 4: 365, 5: 2850 },
  high2: { 3: 57, 4: 570, 5: 4900 },
  wild: { 3: 285, 4: 2850, 5: 20000 },
  scatter: {},
};

type Family = Machine['family'];

const ICONS: Record<Family, Record<SymbolId, { label: string; icon: string }>> = {
  classic: {
    low1: { label: 'Cherry', icon: 'cherry' },
    low2: { label: 'Lemon', icon: 'lemon' },
    low3: { label: 'Plum', icon: 'plum' },
    mid1: { label: 'Bell', icon: 'bell' },
    mid2: { label: 'Bar', icon: 'bar' },
    mid3: { label: 'Star', icon: 'star' },
    high1: { label: 'Seven', icon: 'seven' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  midnight: {
    low1: { label: 'Rose', icon: 'rose' },
    low2: { label: 'Olive', icon: 'glass' },
    low3: { label: 'Plum', icon: 'plum' },
    mid1: { label: 'Bell', icon: 'bell' },
    mid2: { label: 'Dice', icon: 'dice' },
    mid3: { label: 'Star', icon: 'star' },
    high1: { label: 'Seven', icon: 'seven' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  neon: {
    low1: { label: 'Bolt', icon: 'bolt' },
    low2: { label: 'Cherry', icon: 'cherry' },
    low3: { label: 'Star', icon: 'star' },
    mid1: { label: 'Bell', icon: 'bell' },
    mid2: { label: 'Bar', icon: 'bar' },
    mid3: { label: 'Dice', icon: 'dice' },
    high1: { label: 'Seven', icon: 'seven' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  pharaoh: {
    low1: { label: 'Scarab', icon: 'scarab' },
    low2: { label: 'Eye', icon: 'eye' },
    low3: { label: 'Ankh', icon: 'ankh' },
    mid1: { label: 'Cat', icon: 'cat' },
    mid2: { label: 'Vase', icon: 'vase' },
    mid3: { label: 'Star', icon: 'star' },
    high1: { label: 'Pharaoh', icon: 'pharaoh' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  dragon: {
    low1: { label: 'Coin', icon: 'coin' },
    low2: { label: 'Fan', icon: 'fan' },
    low3: { label: 'Lantern', icon: 'lantern' },
    mid1: { label: 'Koi', icon: 'koi' },
    mid2: { label: 'Drum', icon: 'drum' },
    mid3: { label: 'Star', icon: 'star' },
    high1: { label: 'Dragon', icon: 'dragon' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  cosmos: {
    low1: { label: 'Comet', icon: 'comet' },
    low2: { label: 'Moon', icon: 'moon' },
    low3: { label: 'Star', icon: 'star' },
    mid1: { label: 'Planet', icon: 'planet' },
    mid2: { label: 'Asteroid', icon: 'asteroid' },
    mid3: { label: 'Gem', icon: 'gem' },
    high1: { label: 'Nova', icon: 'seven' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
  diamond: {
    low1: { label: 'Heart', icon: 'heart' },
    low2: { label: 'Spade', icon: 'spade' },
    low3: { label: 'Club', icon: 'club' },
    mid1: { label: 'Diamond', icon: 'gem' },
    mid2: { label: 'Bell', icon: 'bell' },
    mid3: { label: 'Star', icon: 'star' },
    high1: { label: 'Seven', icon: 'seven' },
    high2: { label: 'Crown', icon: 'crown' },
    wild: { label: 'Wild', icon: 'wild' },
    scatter: { label: 'Vault', icon: 'vault' },
  },
};

/** Base symbol weights. A machine can shift them with weightBoost. */
const WEIGHTS: Record<SymbolId, number> = {
  low1: 18,
  low2: 16,
  low3: 14,
  mid1: 11,
  mid2: 9,
  mid3: 7,
  high1: 5,
  high2: 3,
  wild: 3,
  scatter: 3,
};

function symbolsFor(family: Family, pay: Record<SymbolId, Payouts>, weightBoost: Partial<Record<SymbolId, number>> = {}): SymbolDef[] {
  const icons = ICONS[family];
  return (Object.keys(WEIGHTS) as SymbolId[]).map((id) => ({
    id,
    label: icons[id].label,
    icon: icons[id].icon,
    weight: WEIGHTS[id] + (weightBoost[id] ?? 0),
    payouts: pay[id],
  }));
}

function make(
  partial: Omit<Machine, 'rows' | 'symbols' | 'strips'> & { pay: Record<SymbolId, Payouts>; weightBoost?: Partial<Record<SymbolId, number>>; seed: number },
): Machine {
  const symbols = symbolsFor(partial.family, partial.pay, partial.weightBoost);
  const { pay: _pay, weightBoost: _boost, seed, ...rest } = partial;
  return {
    ...rest,
    rows: 3,
    symbols,
    strips: buildStrips(symbols, partial.reels, seed, 240),
  };
}

export const MACHINES: Machine[] = [
  make({
    id: 'cherry-parlor',
    name: 'Cherry Parlor',
    tagline: 'Three reels, five lines, and the house lights still warm. The gentlest swings in the house.',
    family: 'classic',
    accent: '#e23d5c',
    levelRequired: 1,
    reels: 3,
    paylines: LINES_3,
    volatility: 'Low',
    freeSpinBonus: 0,
    pay: PAY_CHERRY,
    weightBoost: { low1: 6, wild: 3, high2: -1 },
    seed: 1101,
  }),
  make({
    id: 'midnight-bells',
    name: 'Midnight Bells',
    tagline: 'A quieter room. Twenty lines and an even pace.',
    family: 'midnight',
    accent: '#d7c4a3',
    levelRequired: 2,
    reels: 5,
    paylines: LINES_20,
    volatility: 'Medium',
    freeSpinBonus: 0,
    pay: PAY_MIDNIGHT,
    seed: 2202,
  }),
  make({
    id: 'neon-nights',
    name: 'Neon Nights',
    tagline: 'A sign that never turns off. More Vault symbols, so free spins come around more often.',
    family: 'neon',
    accent: '#3ef0ff',
    levelRequired: 4,
    reels: 5,
    paylines: LINES_20,
    volatility: 'Medium',
    freeSpinBonus: 0,
    pay: PAY_NEON,
    weightBoost: { scatter: 2 },
    seed: 3303,
  }),
  make({
    id: 'pharaohs-chamber',
    name: "Pharaoh's Chamber",
    tagline: 'Sand on the rails and a sealed tomb. Free spins pay a step higher here.',
    family: 'pharaoh',
    accent: '#3ec6c6',
    levelRequired: 6,
    reels: 5,
    paylines: LINES_20,
    volatility: 'High',
    freeSpinBonus: 1,
    pay: PAY_PHARAOH,
    seed: 4404,
  }),
  make({
    id: 'dragon-hoard',
    name: 'Dragon Hoard',
    tagline: 'A jealous dragon. Small wins run thin, and the top lines pay the most on the floor.',
    family: 'dragon',
    accent: '#ffb15a',
    levelRequired: 8,
    reels: 5,
    paylines: LINES_20,
    volatility: 'High',
    freeSpinBonus: 0,
    pay: PAY_DRAGON,
    seed: 5505,
  }),
  make({
    id: 'cosmic-well',
    name: 'Cosmic Well',
    tagline: 'The reels fall farther out here. Free spins pay the highest multipliers.',
    family: 'cosmos',
    accent: '#b9a6ff',
    levelRequired: 11,
    reels: 5,
    paylines: LINES_20,
    volatility: 'High',
    freeSpinBonus: 2,
    pay: PAY_COSMIC,
    seed: 6606,
  }),
  make({
    id: 'diamond-salon',
    name: 'Diamond Salon',
    tagline: 'The last room. Nearly twice the wilds, and wild lines pay like diamonds.',
    family: 'diamond',
    accent: '#d7f4ff',
    levelRequired: 14,
    reels: 5,
    paylines: LINES_20,
    volatility: 'High',
    freeSpinBonus: 0,
    pay: PAY_DIAMOND,
    weightBoost: { wild: 3 },
    seed: 7707,
  }),
];

export function getMachine(id: string): Machine | undefined {
  return MACHINES.find((machine) => machine.id === id);
}

export const LINE_BETS = [2, 5, 10, 25, 50, 100, 250, 500];

export function betOptions(machine: Machine, level: number): number[] {
  const max = maxBetForLevel(level);
  const options = LINE_BETS.map((bet) => bet * machine.paylines.length).filter((total) => total <= max);
  return options.length > 0 ? options : [machine.paylines.length * LINE_BETS[0]];
}
