import {
  DAILY_REWARDS,
  HOURLY_COINS,
  HOURLY_MS,
  JACKPOT_RAKE,
  JACKPOT_SEED,
  WELCOME_COINS,
  WHEEL_PRIZES,
  levelFromXp,
  levelTitle,
  maxBetForLevel,
  vipFromPoints,
  DRAW_TICKET_PRICE,
} from '@/src/data/economy';
import { ACHIEVEMENTS, MISSION_KEYS } from '@/src/data/progress';
import type { Product } from '@/src/data/products';
import { scoreTickets, type DrawResult, type Ticket } from '@/src/games/lottery/draw';
import { getScratchTicket } from '@/src/games/scratch/tickets';
import { AD_DAILY_CAP, AD_REWARD, seasonFor, seasonById, seasonPassKey, seasonReward } from '@/src/data/live';
import { formatCoins, formatUsd, plural, shiftDay, todayKey } from '@/src/lib/format';
import type { Clock, Notice, PendingDraw, PendingScratch, PendingWheel, SaveState, SpendLimitChange, Stats } from '@/src/store/types';
import { emptyStats } from '@/src/store/types';

export type Result = {
  ok: boolean;
  save: SaveState;
  notices: Notice[];
  error?: string;
  amount?: number;
  index?: number;
};

export function liveClock(): Clock {
  return { today: todayKey(), now: Date.now() };
}

export function freshSave(): SaveState {
  return {
    version: 1,
    ageConfirmed: false,
    ageBlocked: false,
    welcomed: false,
    coins: 0,
    xp: 0,
    lifetimeWagered: 0,
    lifetimePurchased: 0,
    ownedThemes: ['velvet', 'midnight', 'sunset'],
    activeTheme: 'velvet',
    ownedBackgrounds: ['hall', 'cabin', 'beach'],
    activeBackground: 'hall',
    ownedStyles: ['classic', 'bubbly', 'winter'],
    activeStyle: 'classic',
    settings: { sound: true, music: true, haptics: true, reducedMotion: false, skipAnimations: false },
    lastDaily: null,
    streak: 0,
    bestStreak: 0,
    lastHourly: null,
    lastWheel: null,
    jackpot: JACKPOT_SEED,
    achievements: {},
    missions: { date: '', progress: {}, claimed: [] },
    stats: emptyStats(),
    freeSpin: null,
    pendingScratch: null,
    pendingDraw: null,
    pendingWheel: null,
    sessions: 0,
    reviewPromptOn: null,
    updatedAt: 0,
    ownedOffers: [],
    adDay: null,
    adClaims: 0,
    seasonId: null,
    seasonPremium: false,
    seasonFreeClaimed: [],
    seasonPremiumClaimed: [],
    spendLimit: null,
    spendLimitPending: null,
    spendMonth: null,
    spentThisMonth: 0,
  };
}

export function hydrateSave(raw: Partial<SaveState> | undefined): SaveState {
  const base = freshSave();
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    version: 1,
    ageBlocked: raw.ageBlocked === true,
    ageConfirmed: raw.ageBlocked === true ? false : raw.ageConfirmed === true,
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    stats: { ...base.stats, ...(raw.stats ?? {}) },
    missions: raw.missions?.progress ? raw.missions : base.missions,
    achievements: raw.achievements ?? {},
    ownedThemes: raw.ownedThemes?.length ? raw.ownedThemes : base.ownedThemes,
    activeTheme: raw.activeTheme || base.activeTheme,
    ownedBackgrounds: raw.ownedBackgrounds?.length ? raw.ownedBackgrounds : base.ownedBackgrounds,
    activeBackground: raw.activeBackground || base.activeBackground,
    ownedStyles: raw.ownedStyles?.length ? raw.ownedStyles : base.ownedStyles,
    activeStyle: raw.activeStyle || base.activeStyle,
    sessions: typeof raw.sessions === 'number' && raw.sessions >= 0 ? raw.sessions : base.sessions,
    reviewPromptOn: typeof raw.reviewPromptOn === 'string' ? raw.reviewPromptOn : null,
    updatedAt: typeof raw.updatedAt === 'number' && raw.updatedAt >= 0 ? raw.updatedAt : base.updatedAt,
    ownedOffers: Array.isArray(raw.ownedOffers) ? raw.ownedOffers.filter((id) => typeof id === 'string') : base.ownedOffers,
    adDay: typeof raw.adDay === 'string' ? raw.adDay : null,
    adClaims: typeof raw.adClaims === 'number' && raw.adClaims >= 0 ? raw.adClaims : 0,
    seasonId: typeof raw.seasonId === 'string' ? raw.seasonId : raw.seasonPremium === true ? '2026-11' : null,
    seasonPremium: raw.seasonPremium === true,
    seasonFreeClaimed: numberList(raw.seasonFreeClaimed),
    seasonPremiumClaimed: numberList(raw.seasonPremiumClaimed),
    spendLimit: dollars(raw.spendLimit),
    spendLimitPending: limitChange(raw.spendLimitPending),
    spendMonth: typeof raw.spendMonth === 'string' ? raw.spendMonth : null,
    spentThisMonth: dollars(raw.spentThisMonth) ?? 0,
  };
}

function dollars(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function limitChange(value: unknown): SpendLimitChange | null {
  if (!value || typeof value !== 'object') return null;
  const { limit, activeAt } = value as { limit?: unknown; activeAt?: unknown };
  if (typeof activeAt !== 'number' || !Number.isFinite(activeAt)) return null;
  if (limit !== null && dollars(limit) === null) return null;
  return { limit: limit as number | null, activeAt };
}

function numberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === 'number' && Number.isFinite(item));
}

export function vipFor(save: SaveState) {
  const points = save.lifetimePurchased + Math.floor(save.lifetimeWagered / 20);
  return vipFromPoints(points);
}

export function streakIfClaimed(save: SaveState, today: string): number {
  if (!save.lastDaily) return 1;
  if (save.lastDaily === today) return save.streak;
  if (save.lastDaily === shiftDay(today, -1)) return save.streak + 1;
  return 1;
}

export function dailyAvailable(save: SaveState, today: string): boolean {
  return save.lastDaily !== today;
}

export function hourlyRemaining(save: SaveState, now: number): number {
  if (!save.lastHourly) return 0;
  return Math.max(0, HOURLY_MS - (now - save.lastHourly));
}

function fail(save: SaveState, error: string): Result {
  return { ok: false, save, notices: [], error };
}

function applyAchievements(save: SaveState): { save: SaveState; notices: Notice[] } {
  let next = save;
  const notices: Notice[] = [];
  for (const achievement of ACHIEVEMENTS) {
    if (next.achievements[achievement.id]) continue;
    if (!achievement.test(next)) continue;
    next = {
      ...next,
      coins: next.coins + achievement.reward,
      achievements: { ...next.achievements, [achievement.id]: Date.now() },
    };
    notices.push({
      title: achievement.name,
      detail: achievement.reward > 0 ? `${achievement.detail} +${formatCoins(achievement.reward)} coins.` : achievement.detail,
    });
  }
  return { save: next, notices };
}

function levelNotices(before: SaveState, after: SaveState): Notice[] {
  const from = levelFromXp(before.xp).level;
  const to = levelFromXp(after.xp).level;
  if (to <= from) return [];
  return [{ title: `Level ${to}`, detail: `${levelTitle(to)}. Your max bet just moved up.` }];
}

function finalize(before: SaveState, draft: SaveState, extra: Notice[] = [], amount?: number, index?: number): Result {
  const achieved = applyAchievements(draft);
  return {
    ok: true,
    save: achieved.save,
    notices: [...extra, ...levelNotices(before, achieved.save), ...achieved.notices],
    amount,
    index,
  };
}

function bumpMissions(save: SaveState, delta: Partial<Record<keyof typeof MISSION_KEYS, number>>, today: string): SaveState {
  let missions = save.missions;
  if (missions.date !== today) missions = { date: today, progress: {}, claimed: [] };
  const progress = { ...missions.progress };
  (Object.keys(delta) as (keyof typeof MISSION_KEYS)[]).forEach((key) => {
    const amount = delta[key];
    if (!amount) return;
    const id = MISSION_KEYS[key];
    progress[id] = (progress[id] ?? 0) + amount;
  });
  return { ...save, missions: { ...missions, date: today, progress } };
}

function withStats(save: SaveState, patch: Partial<Stats>): SaveState {
  return { ...save, stats: { ...save.stats, ...patch } };
}

export function confirmAge(save: SaveState): Result {
  if (save.ageBlocked) return fail(save, 'This device is closed to players under 18.');
  if (save.ageConfirmed && save.welcomed) return { ok: true, save, notices: [] };
  const grant = save.welcomed ? 0 : WELCOME_COINS;
  return {
    ok: true,
    save: { ...save, ageConfirmed: true, welcomed: true, coins: save.coins + grant },
    notices: grant > 0 ? [{ title: 'Welcome to the vault', detail: `${formatCoins(grant)} Velvet Coins are on the house. They have no cash value.` }] : [],
    amount: grant,
  };
}

/** Remember an under-18 answer so a reload does not reopen the gate. */
export function denyAge(save: SaveState): Result {
  return { ok: true, save: { ...save, ageBlocked: true, ageConfirmed: false }, notices: [] };
}

export function resetSave(): SaveState {
  return { ...freshSave(), ageConfirmed: true, welcomed: true, coins: WELCOME_COINS };
}

export function wagerSpin(save: SaveState, bet: number, levelRequired: number, clock = liveClock()): Result {
  const level = levelFromXp(save.xp).level;
  if (level < levelRequired) return fail(save, `Reach level ${levelRequired} to unlock this machine.`);
  const max = maxBetForLevel(level);
  if (!Number.isFinite(bet) || bet <= 0) return fail(save, 'Choose a bet first.');
  if (bet > max) return fail(save, `Level ${level} caps your bet at ${formatCoins(max)} coins.`);
  if (save.coins < bet) return fail(save, 'Not enough coins for that bet.');
  let next: SaveState = {
    ...save,
    coins: save.coins - bet,
    xp: save.xp + Math.max(1, Math.round(bet / 8)),
    lifetimeWagered: save.lifetimeWagered + bet,
  };
  next = withStats(next, { spins: next.stats.spins + 1, totalWagered: next.stats.totalWagered + bet });
  next = bumpMissions(next, { spins: 1, wager: bet }, clock.today);
  return finalize(save, next, [], bet);
}

export function recordFreeSpin(save: SaveState, clock = liveClock()): Result {
  let next = withStats({ ...save, xp: save.xp + 2 }, { spins: save.stats.spins + 1 });
  next = bumpMissions(next, { spins: 1 }, clock.today);
  return finalize(save, next);
}

export function setFreeSpin(save: SaveState, freeSpin: SaveState['freeSpin']): SaveState {
  return { ...save, freeSpin };
}

type WinMeta = {
  kind: 'slot' | 'scratch' | 'draw' | 'bonus';
  multiple?: number;
  scratchMultiple?: number;
  drawMatch?: number;
  star?: boolean;
};

function applyWin(save: SaveState, amount: number, meta: WinMeta, today: string): SaveState {
  if (amount <= 0) return save;
  const stats: Partial<Stats> = {
    totalWon: save.stats.totalWon + amount,
    biggestWin: Math.max(save.stats.biggestWin, amount),
  };
  if (meta.kind === 'slot' || meta.kind === 'scratch' || meta.kind === 'draw') stats.wins = save.stats.wins + 1;
  if (meta.multiple) stats.biggestMultiple = Math.max(save.stats.biggestMultiple, meta.multiple);
  if (meta.scratchMultiple) stats.bestScratchMultiple = Math.max(save.stats.bestScratchMultiple, meta.scratchMultiple);
  if (meta.kind === 'scratch') stats.scratchWins = save.stats.scratchWins + 1;
  if (meta.kind === 'draw') stats.drawWins = save.stats.drawWins + 1;
  if (meta.drawMatch) stats.bestDrawMatch = Math.max(save.stats.bestDrawMatch, meta.drawMatch);
  if (meta.star) stats.starHits = save.stats.starHits + 1;
  let next = withStats({ ...save, coins: save.coins + amount }, stats);
  if (meta.kind === 'slot' || meta.kind === 'scratch' || meta.kind === 'draw') {
    next = bumpMissions(next, { wins: 1 }, today);
  }
  return next;
}

export function creditSlotWin(save: SaveState, amount: number, bet: number, clock = liveClock()): Result {
  const multiple = bet > 0 ? amount / bet : 0;
  const next = applyWin(save, amount, { kind: 'slot', multiple }, clock.today);
  const label = multiple >= 100 ? 'Jackpot' : multiple >= 50 ? 'Ultra win' : multiple >= 25 ? 'Mega win' : 'Big win';
  const notices =
    amount > 0 && multiple >= 10
      ? [{ title: label, detail: `+${formatCoins(amount)} · ${multiple.toFixed(1)}× your bet.` }]
      : [];
  return finalize(save, next, notices, amount);
}

export function buyScratch(save: SaveState, ticketId: string, seed: number, prize: number, clock = liveClock()): Result {
  const ticket = getScratchTicket(ticketId);
  if (!ticket) return fail(save, 'That ticket is not for sale.');
  const price = ticket.price;
  if (save.pendingScratch && !save.pendingScratch.credited) return fail(save, 'Finish the ticket already in your hand.');
  if (save.coins < price) return fail(save, 'Not enough coins for that ticket.');
  const pending: PendingScratch = { ticketId, seed, prize, price, credited: false };
  let next: SaveState = {
    ...save,
    coins: save.coins - price,
    xp: save.xp + Math.max(1, Math.round(price / 8)),
    lifetimeWagered: save.lifetimeWagered + price,
    pendingScratch: pending,
  };
  next = withStats(next, {
    scratchBought: next.stats.scratchBought + 1,
    totalWagered: next.stats.totalWagered + price,
  });
  next = bumpMissions(next, { scratch: 1, wager: price }, clock.today);
  return finalize(save, next, [], price);
}

export function settleScratch(save: SaveState, clock = liveClock()): Result {
  const pending = save.pendingScratch;
  if (!pending) return fail(save, 'No ticket to settle.');
  let next: SaveState = { ...save, pendingScratch: null };
  if (!pending.credited && pending.prize > 0) {
    next = applyWin(next, pending.prize, { kind: 'scratch', scratchMultiple: pending.prize / pending.price }, clock.today);
  }
  const notices =
    pending.prize > 0
      ? [{ title: `Scratch pays ${formatCoins(pending.prize)}`, detail: 'Coins stay in the vault. They have no cash value.' }]
      : [{ title: 'No win on this foil', detail: 'The next ticket is a fresh seal.' }];
  return finalize(save, next, notices, pending.prize);
}

export function purchaseDraw(save: SaveState, tickets: Ticket[], draw: DrawResult, clock = liveClock()): Result {
  if (save.pendingDraw && !save.pendingDraw.credited) return fail(save, 'Let the current draw finish.');
  if (tickets.length < 1) return fail(save, 'Pick at least one ticket.');
  const cost = tickets.length * DRAW_TICKET_PRICE;
  if (save.coins < cost) return fail(save, 'Not enough coins for those tickets.');
  const rake = Math.round(cost * JACKPOT_RAKE);
  const scored = scoreTickets(tickets, draw, save.jackpot + rake);
  const pending: PendingDraw = {
    tickets,
    drawnMain: draw.main,
    drawnStar: draw.star,
    prize: scored.prize,
    jackpotWon: scored.jackpotWon,
    credited: false,
  };
  let next: SaveState = {
    ...save,
    coins: save.coins - cost,
    xp: save.xp + Math.max(1, Math.round(cost / 8)),
    lifetimeWagered: save.lifetimeWagered + cost,
    jackpot: scored.nextJackpot,
    pendingDraw: pending,
  };
  next = withStats(next, {
    draws: next.stats.draws + 1,
    ticketsBought: next.stats.ticketsBought + tickets.length,
    totalWagered: next.stats.totalWagered + cost,
  });
  next = bumpMissions(next, { draws: 1, wager: cost }, clock.today);
  return finalize(save, next, [], cost);
}

export function settleDraw(save: SaveState, clock = liveClock()): Result {
  const pending = save.pendingDraw;
  if (!pending) return fail(save, 'No draw to settle.');
  let next: SaveState = { ...save, pendingDraw: null };
  const bestMatch = pending.tickets.reduce((best, ticket) => {
    const matches = ticket.main.filter((n) => pending.drawnMain.includes(n)).length;
    return Math.max(best, matches);
  }, 0);
  const star = pending.tickets.some((ticket) => ticket.star === pending.drawnStar);
  if (!pending.credited && pending.prize > 0) {
    next = applyWin(next, pending.prize, { kind: 'draw', drawMatch: bestMatch, star }, clock.today);
  } else if (bestMatch > 0 || star) {
    next = withStats(next, {
      bestDrawMatch: Math.max(next.stats.bestDrawMatch, bestMatch),
      starHits: next.stats.starHits + (star ? 1 : 0),
    });
  }
  const notices = pending.jackpotWon
    ? [{ title: 'Vault jackpot', detail: `${formatCoins(pending.prize)} coins. The meter resets. Still no cash value.` }]
    : pending.prize > 0
      ? [{ title: `Draw pays ${formatCoins(pending.prize)}`, detail: 'A coin prize, not cash.' }]
      : [{ title: 'No winning numbers', detail: 'The jackpot meter still grew.' }];
  return finalize(save, next, notices, pending.prize);
}

export function startWheel(save: SaveState, index: number, clock = liveClock()): Result {
  if (save.pendingWheel && !save.pendingWheel.credited) return fail(save, 'Your wheel spin is still resolving.');
  if (save.lastWheel === clock.today) return fail(save, 'The wheel has already been spun today.');
  const amount = Math.round(WHEEL_PRIZES[index] * vipFor(save).multiplier);
  const pending: PendingWheel = { index, amount, credited: false };
  const next = withStats(
    { ...save, lastWheel: clock.today, pendingWheel: pending },
    { wheelSpins: save.stats.wheelSpins + 1 },
  );
  return finalize(save, next, [], amount, index);
}

export function settleWheel(save: SaveState): Result {
  const pending = save.pendingWheel;
  if (!pending) return fail(save, 'No wheel spin waiting.');
  if (pending.credited) return { ok: true, save: { ...save, pendingWheel: null }, notices: [] };
  const next = { ...save, pendingWheel: null, coins: save.coins + pending.amount };
  return finalize(save, next, [{ title: 'Wheel prize', detail: `+${formatCoins(pending.amount)} Velvet Coins.` }], pending.amount, pending.index);
}

export function claimDaily(save: SaveState, clock = liveClock()): Result {
  if (!dailyAvailable(save, clock.today)) return fail(save, 'You already claimed today’s bonus.');
  const streak = streakIfClaimed(save, clock.today);
  const base = DAILY_REWARDS[(streak - 1) % DAILY_REWARDS.length];
  const amount = Math.round(base * vipFor(save).multiplier);
  const next: SaveState = {
    ...save,
    coins: save.coins + amount,
    lastDaily: clock.today,
    streak,
    bestStreak: Math.max(save.bestStreak, streak),
  };
  const day = ((streak - 1) % DAILY_REWARDS.length) + 1;
  return finalize(save, next, [{ title: `Day ${day} bonus`, detail: `+${formatCoins(amount)} coins. Come back tomorrow to keep the streak.` }], amount);
}

export function claimHourly(save: SaveState, clock = liveClock()): Result {
  const wait = hourlyRemaining(save, clock.now);
  if (wait > 0) return fail(save, 'The hourly tray is still refilling.');
  const amount = Math.round(HOURLY_COINS * vipFor(save).multiplier);
  const next = withStats(
    { ...save, coins: save.coins + amount, lastHourly: clock.now },
    { hourlyClaims: save.stats.hourlyClaims + 1 },
  );
  return finalize(save, next, [{ title: 'Hourly coins', detail: `+${formatCoins(amount)}. Another tray in an hour.` }], amount);
}

export function claimMission(save: SaveState, missionId: string, target: number, reward: number, clock = liveClock()): Result {
  const missions = save.missions.date === clock.today ? save.missions : { date: clock.today, progress: {}, claimed: [] };
  const progress = missions.progress[missionId] ?? 0;
  if (missions.claimed.includes(missionId)) return fail(save, 'That mission is already claimed.');
  if (progress < target) return fail(save, 'That mission is not finished yet.');
  const next: SaveState = {
    ...save,
    coins: save.coins + reward,
    missions: { ...missions, claimed: [...missions.claimed, missionId] },
  };
  return finalize(save, next, [{ title: 'Mission complete', detail: `+${formatCoins(reward)} coins.` }], reward);
}

export function buyThemeWithCoins(save: SaveState, theme: { id: string; name: string; coinPrice: number; premium: boolean }): Result {
  if (save.ownedThemes.includes(theme.id)) return fail(save, 'You already own this theme.');
  if (theme.premium && save.coins < theme.coinPrice) return fail(save, 'Not enough coins for that theme.');
  const price = theme.premium ? theme.coinPrice : 0;
  const next = withStats(
    {
      ...save,
      coins: save.coins - price,
      ownedThemes: [...save.ownedThemes, theme.id],
      activeTheme: theme.id,
    },
    { themesBought: save.stats.themesBought + (theme.premium ? 1 : 0) },
  );
  return finalize(save, next, [{ title: `${theme.name} unlocked`, detail: 'The room changes. The coins do not become cash.' }]);
}

export function applyTheme(save: SaveState, themeId: string): Result {
  if (!save.ownedThemes.includes(themeId)) return fail(save, 'That theme is still locked.');
  return { ok: true, save: { ...save, activeTheme: themeId }, notices: [] };
}

export type CosmeticOffer = {
  id: string;
  name: string;
  coinPrice: number;
  levelRequired: number;
  iapProductId?: string;
};

function cosmeticUnlocked(save: SaveState, owned: string[], item: CosmeticOffer): boolean {
  if (owned.includes(item.id)) return true;
  if (item.coinPrice === 0 && item.levelRequired === 0 && !item.iapProductId) return true;
  if (item.levelRequired > 0 && item.coinPrice === 0 && !item.iapProductId && levelFromXp(save.xp).level >= item.levelRequired) return true;
  return false;
}

function buyCosmetic(
  save: SaveState,
  item: CosmeticOffer,
  owned: string[],
  assign: (nextOwned: string[]) => SaveState,
  noun: string,
): Result {
  if (owned.includes(item.id)) return fail(save, `You already own this ${noun}.`);
  if (item.coinPrice <= 0) {
    return fail(save, item.levelRequired > 0 ? `Reach level ${item.levelRequired} to unlock this ${noun}.` : `This ${noun} is in the mock store.`);
  }
  if (save.coins < item.coinPrice) return fail(save, `Not enough coins for that ${noun}.`);
  const next = assign([...owned, item.id]);
  return finalize(save, { ...next, coins: save.coins - item.coinPrice }, [
    { title: `${item.name} unlocked`, detail: 'Cosmetic only. The coins do not become cash.' },
  ]);
}

function equipCosmetic(save: SaveState, item: CosmeticOffer, owned: string[], assign: (nextOwned: string[]) => SaveState, noun: string): Result {
  if (!cosmeticUnlocked(save, owned, item)) {
    if (item.levelRequired > 0 && levelFromXp(save.xp).level < item.levelRequired) {
      return fail(save, `Reach level ${item.levelRequired} for this ${noun}.`);
    }
    return fail(save, `That ${noun} is still locked.`);
  }
  const nextOwned = owned.includes(item.id) ? owned : [...owned, item.id];
  return { ok: true, save: assign(nextOwned), notices: [] };
}

export function buyBackgroundWithCoins(save: SaveState, item: CosmeticOffer): Result {
  return buyCosmetic(
    save,
    item,
    save.ownedBackgrounds,
    (ownedBackgrounds) => ({ ...save, ownedBackgrounds, activeBackground: item.id }),
    'backdrop',
  );
}

export function applyBackground(save: SaveState, item: CosmeticOffer): Result {
  return equipCosmetic(
    save,
    item,
    save.ownedBackgrounds,
    (ownedBackgrounds) => ({ ...save, ownedBackgrounds, activeBackground: item.id }),
    'backdrop',
  );
}

export function buyStyleWithCoins(save: SaveState, item: CosmeticOffer): Result {
  return buyCosmetic(
    save,
    item,
    save.ownedStyles,
    (ownedStyles) => ({ ...save, ownedStyles, activeStyle: item.id }),
    'style',
  );
}

export function applyStyle(save: SaveState, item: CosmeticOffer): Result {
  return equipCosmetic(save, item, save.ownedStyles, (ownedStyles) => ({ ...save, ownedStyles, activeStyle: item.id }), 'style');
}

export function grantProduct(save: SaveState, product: Product, clock = liveClock()): Result {
  const offers = save.ownedOffers ?? [];
  const season = product.seasonPass ? seasonFor(clock.today) : null;
  const seasonKey = season ? seasonPassKey(season.id) : '';
  if (product.oneTime && offers.includes(product.id)) return fail(save, 'That offer was already used.');
  if (season && offers.includes(seasonKey)) return fail(save, 'You already have this month’s pass.');
  const themeNew = Boolean(product.themeId && !save.ownedThemes.includes(product.themeId));
  const backgroundNew = Boolean(product.backgroundId && !save.ownedBackgrounds.includes(product.backgroundId));
  const styleNew = Boolean(product.styleId && !save.ownedStyles.includes(product.styleId));
  const cosmeticAsked = Boolean(product.themeId || product.backgroundId || product.styleId);
  const cosmeticNew = themeNew || backgroundNew || styleNew;
  if (!product.coins && !product.seasonPass && cosmeticAsked && !cosmeticNew) {
    if (product.themeId) return fail(save, 'You already own this theme.');
    if (product.backgroundId) return fail(save, 'You already own this backdrop.');
    return fail(save, 'You already own this style.');
  }
  let next = save;
  const notices: Notice[] = [];
  if (product.coins) {
    next = withStats(
      { ...next, coins: next.coins + product.coins, lifetimePurchased: next.lifetimePurchased + product.coins },
      { packsBought: next.stats.packsBought + 1 },
    );
    notices.push({ title: 'Coins added', detail: `+${formatCoins(product.coins)} Velvet Coins from the mock store. They have no cash value.` });
  }
  if (themeNew && product.themeId) {
    next = withStats(
      { ...next, ownedThemes: [...next.ownedThemes, product.themeId], activeTheme: product.themeId },
      { themesBought: next.stats.themesBought + 1 },
    );
    notices.push({ title: product.title, detail: 'Theme unlocked. Cosmetic only.' });
  }
  if (backgroundNew && product.backgroundId) {
    next = { ...next, ownedBackgrounds: [...next.ownedBackgrounds, product.backgroundId], activeBackground: product.backgroundId };
    notices.push({ title: product.title, detail: 'Backdrop unlocked. Cosmetic only.' });
  }
  if (styleNew && product.styleId) {
    next = { ...next, ownedStyles: [...next.ownedStyles, product.styleId], activeStyle: product.styleId };
    notices.push({ title: product.title, detail: 'Game style unlocked. Cosmetic only.' });
  }
  if (season) {
    const styleOwned = next.ownedStyles.includes(season.styleId);
    if (!styleOwned) {
      next = { ...next, ownedStyles: [...next.ownedStyles, season.styleId], activeStyle: season.styleId };
      notices.push({ title: season.name, detail: 'This month’s style is yours to keep. Cosmetic only.' });
    }
    next = {
      ...next,
      seasonId: season.id,
      seasonPremium: true,
      seasonFreeClaimed: save.seasonId === season.id ? next.seasonFreeClaimed : [],
      seasonPremiumClaimed: save.seasonId === season.id ? next.seasonPremiumClaimed : [],
      ownedOffers: [...(next.ownedOffers ?? []), seasonKey],
    };
    notices.push({ title: 'Premium track open', detail: `${season.name} can be claimed this month. Next month is a new pass. Coins have no cash value.` });
  }
  if (product.oneTime) next = { ...next, ownedOffers: [...(next.ownedOffers ?? []), product.id] };
  return finalize(save, next, notices, product.coins ?? 0);
}

/** Unlock rooms, themes, styles, and the season pass again. Does not pay coins a second time. */
export function restoreOwned(save: SaveState, product: Product): { save: SaveState; changed: boolean } {
  if (product.type !== 'non_consumable') return { save, changed: false };
  let next = save;
  let changed = false;
  if (product.themeId && !next.ownedThemes.includes(product.themeId)) {
    next = { ...next, ownedThemes: [...next.ownedThemes, product.themeId] };
    changed = true;
  }
  if (product.backgroundId && !next.ownedBackgrounds.includes(product.backgroundId)) {
    next = { ...next, ownedBackgrounds: [...next.ownedBackgrounds, product.backgroundId] };
    changed = true;
  }
  if (product.styleId && !next.ownedStyles.includes(product.styleId)) {
    next = { ...next, ownedStyles: [...next.ownedStyles, product.styleId] };
    changed = true;
  }
  const offers = next.ownedOffers ?? [];
  if (product.oneTime && !offers.includes(product.id)) {
    next = { ...next, ownedOffers: [...offers, product.id] };
    changed = true;
  }
  return { save: next, changed };
}

/** Restore one month’s pass. The style stays. Premium opens only if that month is current. */
export function restoreSeasonReceipt(save: SaveState, seasonId: string, today: string): { save: SaveState; changed: boolean } {
  const season = seasonById(seasonId);
  if (!season) return { save, changed: false };
  let next = save;
  let changed = false;
  if (!next.ownedStyles.includes(season.styleId)) {
    next = { ...next, ownedStyles: [...next.ownedStyles, season.styleId] };
    changed = true;
  }
  const key = seasonPassKey(season.id);
  if (!(next.ownedOffers ?? []).includes(key)) {
    next = { ...next, ownedOffers: [...(next.ownedOffers ?? []), key] };
    changed = true;
  }
  const current = seasonFor(today);
  if (season.id === current.id && !(next.seasonId === season.id && next.seasonPremium)) {
    next = { ...next, seasonId: season.id, seasonPremium: true };
    changed = true;
  }
  return { save: next, changed };
}

/** Raising or removing a spending limit waits this long. Lowering it works at once. */
export const SPEND_LIMIT_COOL_OFF_MS = 24 * 60 * 60 * 1000;

/** The cap in force at `now`, counting a raise whose cool-off has passed. */
export function activeSpendLimit(save: SaveState, now: number): number | null {
  const change = save.spendLimitPending;
  if (change && now >= change.activeAt) return change.limit;
  return save.spendLimit;
}

/** A raise or removal that has not taken effect yet. */
export function waitingSpendLimit(save: SaveState, now: number): SpendLimitChange | null {
  const change = save.spendLimitPending;
  return change && now < change.activeAt ? change : null;
}

export function spentThisMonth(save: SaveState, today: string): number {
  return save.spendMonth === today.slice(0, 7) ? save.spentThisMonth : 0;
}

export function setSpendLimit(save: SaveState, limit: number | null, clock = liveClock()): Result {
  if (limit !== null && dollars(limit) === null) return fail(save, 'Choose a limit of $0 or more.');
  const current = activeSpendLimit(save, clock.now);
  const settled: SaveState = { ...save, spendLimit: current, spendLimitPending: null };
  if (limit === current) {
    const cancelled = waitingSpendLimit(save, clock.now) !== null;
    const detail = current === 0 ? 'Purchases stay off.' : `Your ${formatUsd(current ?? 0)} limit stays.`;
    return { ok: true, save: settled, notices: cancelled ? [{ title: 'Limit change cancelled', detail }] : [] };
  }
  if (limit !== null && (current === null || limit < current)) {
    return {
      ok: true,
      save: { ...settled, spendLimit: limit },
      notices: [{ title: 'Spending limit set', detail: limit === 0 ? 'Purchases are off, starting now.' : `${formatUsd(limit)} a month, starting now.` }],
    };
  }
  const hours = Math.round(SPEND_LIMIT_COOL_OFF_MS / 3_600_000);
  return {
    ok: true,
    save: { ...settled, spendLimitPending: { limit, activeAt: clock.now + SPEND_LIMIT_COOL_OFF_MS } },
    notices: [
      {
        title: limit === null ? 'Limit removal requested' : 'Limit raise requested',
        detail: `${limit === null ? 'Your limit comes off' : `Your limit moves to ${formatUsd(limit)}`} in ${plural(hours, 'hour')}. Until then, ${current === 0 ? 'purchases stay off' : `the ${formatUsd(current ?? 0)} limit stays`}.`,
      },
    ],
  };
}

/** Refuses a purchase that would pass the player's monthly limit. Changes nothing. */
export function checkSpend(save: SaveState, priceUsd: number, clock = liveClock()): Result {
  const limit = activeSpendLimit(save, clock.now);
  if (limit === null) return { ok: true, save, notices: [] };
  if (limit === 0) return fail(save, 'Purchases are off. You can change this in Settings.');
  const spent = spentThisMonth(save, clock.today);
  if (spent + priceUsd > limit + 0.001) {
    return fail(save, `That would pass your ${formatUsd(limit)} monthly limit. ${formatUsd(Math.max(0, limit - spent))} is left this month.`);
  }
  return { ok: true, save, notices: [] };
}

/** Counts a completed store purchase toward this month's spending. */
export function recordSpend(save: SaveState, priceUsd: number, clock = liveClock()): SaveState {
  const spent = spentThisMonth(save, clock.today) + priceUsd;
  return { ...save, spendMonth: clock.today.slice(0, 7), spentThisMonth: Math.round(spent * 100) / 100 };
}

export function claimAd(save: SaveState, clock = liveClock()): Result {
  const sameDay = save.adDay === clock.today;
  const count = sameDay ? save.adClaims : 0;
  if (count >= AD_DAILY_CAP) return fail(save, 'That is all the ad coins for today.');
  const next: SaveState = {
    ...save,
    coins: save.coins + AD_REWARD,
    adDay: clock.today,
    adClaims: count + 1,
  };
  return finalize(save, next, [{ title: 'Ad coins', detail: `+${formatCoins(AD_REWARD)} Velvet Coins. They have no cash value.` }], AD_REWARD);
}

export function adsLeft(save: SaveState, today: string): number {
  const count = save.adDay === today ? save.adClaims : 0;
  return Math.max(0, AD_DAILY_CAP - count);
}

export function claimSeasonDay(save: SaveState, day: number, track: 'free' | 'premium', clock = liveClock()): Result {
  const season = seasonFor(clock.today);
  const aligned: SaveState =
    save.seasonId === season.id
      ? save
      : { ...save, seasonId: season.id, seasonPremium: false, seasonFreeClaimed: [], seasonPremiumClaimed: [] };
  if (season.day == null || day < 1 || day > season.day || day > season.days) return fail(save, 'That day is not open.');
  if (track === 'premium' && !aligned.seasonPremium) return fail(save, 'The premium track is still locked.');
  const claimed = track === 'free' ? aligned.seasonFreeClaimed : aligned.seasonPremiumClaimed;
  if (claimed.includes(day)) return fail(save, 'That day is already claimed.');
  const amount = seasonReward(day, track, season.days);
  const next: SaveState = {
    ...aligned,
    coins: aligned.coins + amount,
    seasonFreeClaimed: track === 'free' ? [...aligned.seasonFreeClaimed, day] : aligned.seasonFreeClaimed,
    seasonPremiumClaimed: track === 'premium' ? [...aligned.seasonPremiumClaimed, day] : aligned.seasonPremiumClaimed,
  };
  return finalize(save, next, [{ title: `${season.name} day ${day}`, detail: `+${formatCoins(amount)} coins. No cash value.` }], amount);
}
