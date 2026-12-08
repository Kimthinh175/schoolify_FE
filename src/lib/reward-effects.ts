'use client';

import * as React from 'react';
import { StudentInventory } from '@/types';

export interface EquippedBadge {
  itemId: string;
  name: string;
  imageUrl?: string;
  equippedAt: string;
}

export interface RewardEffectsState {
  equippedBadges: EquippedBadge[];
  galaxyProfileEnabled: boolean;
  cyberNeonEnabled: boolean;
  aiProExpiresAt: string | null;
}

const DEFAULT_EFFECTS: RewardEffectsState = {
  equippedBadges: [],
  galaxyProfileEnabled: false,
  cyberNeonEnabled: false,
  aiProExpiresAt: null,
};

export const REWARD_EFFECTS_UPDATED_EVENT = 'schoolify-reward-effects-updated';

function getStorageKey(userId?: string | null): string {
  return `schoolify_reward_effects_${userId || 'guest'}`;
}

export function getInventoryStorageKey(userId?: string | null): string {
  return `schoolify_local_inventory_${userId || 'guest'}`;
}

export function getRewardEffects(userId?: string | null): RewardEffectsState {
  if (typeof window === 'undefined') return DEFAULT_EFFECTS;
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return DEFAULT_EFFECTS;
    const parsed = JSON.parse(raw);
    return {
      equippedBadges: Array.isArray(parsed.equippedBadges) ? parsed.equippedBadges : [],
      galaxyProfileEnabled: Boolean(parsed.galaxyProfileEnabled),
      cyberNeonEnabled: Boolean(parsed.cyberNeonEnabled),
      aiProExpiresAt: typeof parsed.aiProExpiresAt === 'string' ? parsed.aiProExpiresAt : null,
    };
  } catch {
    return DEFAULT_EFFECTS;
  }
}

export function applyCyberNeonDom(enabled: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (enabled) {
    root.setAttribute('data-reward-theme', 'cyber-neon');
    root.classList.add('cyber-neon');
  } else {
    root.removeAttribute('data-reward-theme');
    root.classList.remove('cyber-neon');
  }
}

export function saveRewardEffects(state: RewardEffectsState, userId?: string | null) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
    applyCyberNeonDom(state.cyberNeonEnabled);
    window.dispatchEvent(
      new CustomEvent(REWARD_EFFECTS_UPDATED_EVENT, { detail: { state, userId } })
    );
  } catch {}
}

export function isAiProPassActive(effects: RewardEffectsState): boolean {
  if (!effects.aiProExpiresAt) return false;
  return new Date(effects.aiProExpiresAt).getTime() > Date.now();
}

export function toggleEquippedBadge(
  badge: { itemId: string; name: string; imageUrl?: string },
  userId?: string | null
): { state: RewardEffectsState; equipped: boolean } {
  const current = getRewardEffects(userId);
  const exists = current.equippedBadges.some((b) => b.itemId === badge.itemId);
  const nextBadges = exists
    ? current.equippedBadges.filter((b) => b.itemId !== badge.itemId)
    : [
        {
          itemId: badge.itemId,
          name: badge.name,
          imageUrl: badge.imageUrl,
          equippedAt: new Date().toISOString(),
        },
        ...current.equippedBadges,
      ].slice(0, 4);

  const nextState: RewardEffectsState = {
    ...current,
    equippedBadges: nextBadges,
  };
  saveRewardEffects(nextState, userId);
  return { state: nextState, equipped: !exists };
}

export function setGalaxyProfileEffect(
  enabled: boolean,
  userId?: string | null
): RewardEffectsState {
  const current = getRewardEffects(userId);
  const nextState: RewardEffectsState = {
    ...current,
    galaxyProfileEnabled: enabled,
  };
  if (typeof window !== 'undefined') {
    if (enabled) {
      window.localStorage.setItem('schoolify_avatar_frame', 'GALAXY');
      window.dispatchEvent(
        new CustomEvent('avatar-frame-updated', { detail: { tier: 'GALAXY' } })
      );
    } else if (window.localStorage.getItem('schoolify_avatar_frame') === 'GALAXY') {
      window.localStorage.setItem('schoolify_avatar_frame', 'DEFAULT');
      window.dispatchEvent(
        new CustomEvent('avatar-frame-updated', { detail: { tier: 'DEFAULT' } })
      );
    }
  }
  saveRewardEffects(nextState, userId);
  return nextState;
}

export function setCyberNeonEffect(
  enabled: boolean,
  userId?: string | null
): RewardEffectsState {
  const current = getRewardEffects(userId);
  const nextState: RewardEffectsState = {
    ...current,
    cyberNeonEnabled: enabled,
  };
  saveRewardEffects(nextState, userId);
  return nextState;
}

export function activateAiProPass(
  days = 7,
  userId?: string | null
): RewardEffectsState {
  const current = getRewardEffects(userId);
  const baseTime =
    current.aiProExpiresAt && new Date(current.aiProExpiresAt).getTime() > Date.now()
      ? new Date(current.aiProExpiresAt).getTime()
      : Date.now();
  const expiresAt = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();
  const nextState: RewardEffectsState = {
    ...current,
    aiProExpiresAt: expiresAt,
  };
  saveRewardEffects(nextState, userId);
  return nextState;
}

export function getLocalInventoryItems(userId?: string | null): StudentInventory[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getInventoryStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markInventoryItemUsed(
  inventoryId: string,
  userId?: string | null,
  extra?: Partial<StudentInventory>
): StudentInventory[] {
  const list = getLocalInventoryItems(userId);
  const nowIso = new Date().toISOString();
  const next = list.map((item) =>
    item.id === inventoryId
      ? {
          ...item,
          active: false,
          used_at: item.used_at || nowIso,
          ...extra,
        }
      : item
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getInventoryStorageKey(userId), JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function useRewardEffects(userId?: string | null) {
  const [effects, setEffects] = React.useState<RewardEffectsState>(DEFAULT_EFFECTS);

  React.useEffect(() => {
    const sync = () => {
      const loaded = getRewardEffects(userId);
      setEffects(loaded);
      applyCyberNeonDom(loaded.cyberNeonEnabled);
    };
    sync();

    window.addEventListener(REWARD_EFFECTS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(REWARD_EFFECTS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [userId]);

  return {
    effects,
    isAiPro: isAiProPassActive(effects),
  };
}
