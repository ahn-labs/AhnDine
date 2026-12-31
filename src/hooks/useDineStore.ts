import { useCallback, useEffect, useState } from 'react';
import { SEED_RESTAURANTS, SEED_VISITS } from '../data/seedRestaurants';
import type { ExportPayload, Restaurant, VisitRecord } from '../types/dine';

const RESTAURANTS_KEY = 'ahndine:restaurants:v1';
const VISITS_KEY = 'ahndine:visits:v1';
const SEED_VERSION_KEY = 'ahndine:seed_version:v1';
const CURRENT_SEED_VERSION = 8;

const MENU_PATCH_V4 = new Set([
  'rest-thepho',
  'rest-jojo',
  'rest-simji',
  'rest-gullojangsaeng',
  'rest-casserole-and-more',
]);

const MENU_PATCH_V5 = new Set([
  'rest-sudal',
  'rest-leewoocheol-samgyetang',
  'rest-hongrim',
  'rest-duryu-haemultang',
  'rest-hyojadong-sottukkeong',
  'rest-gullojangsaeng',
  'rest-hobak-chueotang',
  'rest-simji',
]);

const MENU_PATCH_V6 = new Set(['rest-thepho', 'rest-jojo']);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function loadInitialRestaurants(): Restaurant[] {
  const saved = loadJson<Restaurant[] | null>(RESTAURANTS_KEY, null);
  if (!saved) {
    try {
      localStorage.setItem(SEED_VERSION_KEY, String(CURRENT_SEED_VERSION));
    } catch {
      // ignore
    }
    return SEED_RESTAURANTS;
  }

  let savedSeedVersion = 1;
  try {
    savedSeedVersion = Number(localStorage.getItem(SEED_VERSION_KEY) || '1');
  } catch {
    savedSeedVersion = 1;
  }

  if (savedSeedVersion < CURRENT_SEED_VERSION) {
    const seedById = new Map(SEED_RESTAURANTS.map((r) => [r.id, r]));
    const updated = saved.map((r) => {
      const seed = seedById.get(r.id);
      const next = { ...r };
      if (
        savedSeedVersion < 8 &&
        seed?.image &&
        (!next.image || next.image.endsWith('.png'))
      ) {
        next.image = seed.image;
      }
      if (
        (savedSeedVersion < 4 && MENU_PATCH_V4.has(r.id)) ||
        (savedSeedVersion < 5 && MENU_PATCH_V5.has(r.id)) ||
        (savedSeedVersion < 6 && MENU_PATCH_V6.has(r.id))
      ) {
        if (seed) {
          next.signatureMenus = seed.signatureMenus;
          next.memo = seed.memo;
        }
      }
      return next;
    });
    const existingIds = new Set(updated.map((r) => r.id));
    const additions = SEED_RESTAURANTS.filter((r) => !existingIds.has(r.id));
    try {
      localStorage.setItem(SEED_VERSION_KEY, String(CURRENT_SEED_VERSION));
    } catch {
      // ignore
    }
    return additions.length > 0 ? [...updated, ...additions] : updated;
  }

  return saved;
}

export function useDineStore() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(loadInitialRestaurants);
  const [visits, setVisits] = useState<VisitRecord[]>(() =>
    loadJson<VisitRecord[]>(VISITS_KEY, SEED_VISITS)
  );

  useEffect(() => {
    try {
      localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(restaurants));
    } catch {
      // ignore quota error
    }
  }, [restaurants]);

  useEffect(() => {
    try {
      localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
    } catch {
      // ignore quota error
    }
  }, [visits]);

  const upsertRestaurant = useCallback((restaurant: Restaurant) => {
    setRestaurants((prev) => {
      const exists = prev.some((r) => r.id === restaurant.id);
      if (exists) {
        return prev.map((r) => (r.id === restaurant.id ? restaurant : r));
      }
      return [restaurant, ...prev];
    });
  }, []);

  const deleteRestaurant = useCallback((id: string) => {
    setRestaurants((prev) => prev.filter((r) => r.id !== id));
    setVisits((prev) => prev.filter((v) => v.restaurantId !== id));
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setRestaurants((prev) =>
      prev.map((r) => (r.id === id ? { ...r, favorite: !r.favorite } : r))
    );
  }, []);

  const updateWeight = useCallback((id: string, weight: number) => {
    const clamped = Math.min(5, Math.max(1, Math.round(weight)));
    setRestaurants((prev) =>
      prev.map((r) => (r.id === id ? { ...r, weight: clamped } : r))
    );
  }, []);

  const addVisit = useCallback((visit: Omit<VisitRecord, 'id' | 'createdAt'>) => {
    const record: VisitRecord = {
      ...visit,
      id: `visit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setVisits((prev) => [record, ...prev]);
    return record;
  }, []);

  const deleteVisit = useCallback((id: string) => {
    setVisits((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const exportData = useCallback((): ExportPayload => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      restaurants,
      visits,
    };
  }, [restaurants, visits]);

  const importData = useCallback((payload: ExportPayload) => {
    if (!Array.isArray(payload.restaurants) || !Array.isArray(payload.visits)) {
      throw new Error('유효하지 않은 백업 파일 형식입니다.');
    }
    setRestaurants(payload.restaurants);
    setVisits(payload.visits);
  }, []);

  return {
    restaurants,
    visits,
    upsertRestaurant,
    deleteRestaurant,
    toggleFavorite,
    updateWeight,
    addVisit,
    deleteVisit,
    exportData,
    importData,
  };
}
