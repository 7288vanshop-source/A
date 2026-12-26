export const STARTER_CAR_ID = 'kuro-s140';
export const GOD_CAR_ID = 'god-eclipse-x';
const PROFILE_STORAGE_KEY = 'pv_player_profile_v1';
const SECRET_CODE_HASH = 'vansh_gamer';

export interface PlayerProfile {
  name: string;
  money: number;
  ownedCarIds: string[];
}

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'RACER',
  money: 2500,
  ownedCarIds: [STARTER_CAR_ID],
};

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE, ownedCarIds: [STARTER_CAR_ID] };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const owned = Array.isArray(parsed.ownedCarIds)
      ? Array.from(new Set([STARTER_CAR_ID, ...parsed.ownedCarIds.filter((id) => typeof id === 'string')]))
      : [STARTER_CAR_ID];
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 18) : 'RACER',
      money: typeof parsed.money === 'number' && Number.isFinite(parsed.money) ? Math.max(0, Math.floor(parsed.money)) : 2500,
      ownedCarIds: owned,
    };
  } catch {
    return { ...DEFAULT_PROFILE, ownedCarIds: [STARTER_CAR_ID] };
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function verifySecretUnlockCode(input: string): boolean {
  return input.trim() === SECRET_CODE_HASH;
}

export function formatMoney(amount: number): string {
  return `$${Math.max(0, Math.floor(amount)).toLocaleString('en-US')}`;
}

export function calculateRaceReward(
  position: number,
  driftMeters: number,
  airMeters: number,
  knockdowns: number,
  isNewBest: boolean
): number {
  const posBonus =
    position === 1
      ? 2200
      : position === 2
        ? 1500
        : position === 3
          ? 1100
          : position === 4
            ? 800
            : position === 5
              ? 600
              : 450;
  const driftBonus = Math.min(800, Math.round(driftMeters * 1.6));
  const airBonus = Math.min(500, Math.round(airMeters * 2.2));
  const koBonus = knockdowns * 200;
  const bestBonus = isNewBest ? 500 : 0;
  return posBonus + driftBonus + airBonus + koBonus + bestBonus;
}
