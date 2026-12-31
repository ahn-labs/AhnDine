import type {
  MenuRecommendationGroup,
  RecommendMode,
  Restaurant,
  RestaurantInsight,
  VisitRecord,
} from '../types/dine';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysFromToday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - target.getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

export function formatRelativeVisit(days: number | null): string {
  if (days === null) return '방문 기록 없음';
  if (days === 0) return '오늘 방문';
  if (days === 1) return '어제 방문';
  if (days < 7) return `${days}일 전`;
  if (days < 30) return `${Math.floor(days / 7)}주 전 (${days}일)`;
  return `${Math.floor(days / 30)}개월 전 (${days}일)`;
}

function getRecencyMultiplier(days: number | null): number {
  if (days === null) return 1.85; // 아직 안 가본 맛집은 신선도 보너스
  if (days === 0) return 0.15; // 오늘 먹은 곳은 강한 쿨타임
  if (days <= 2) return 0.35; // 1~2일 전
  if (days <= 5) return 0.85; // 3~5일 전
  if (days <= 10) return 1.35; // 6~10일 전
  if (days <= 20) return 1.8; // 11~20일 전
  return 2.3; // 21일 이상 오래 안 간 곳
}

function buildReason(
  days: number | null,
  isFavorite: boolean,
  mode: RecommendMode
): { label: string; tone: RestaurantInsight['reasonTone'] } {
  if (mode === 'random') {
    return { label: '랜덤 추천', tone: 'sky' };
  }
  if (mode === 'favorite') {
    return isFavorite
      ? { label: '즐겨찾는 맛집', tone: 'gold' }
      : { label: '추천 후보', tone: 'sky' };
  }
  if (days === null) {
    return { label: '첫 방문 추천', tone: 'emerald' };
  }
  if (days >= 14) {
    return { label: `${days}일 만에 추천`, tone: 'gold' };
  }
  if (days >= 7) {
    return { label: `${days}일 경과 · 다시 갈 때`, tone: 'emerald' };
  }
  if (days === 0) {
    return { label: '오늘 방문', tone: 'muted' };
  }
  if (days <= 2) {
    return { label: `${days}일 전 방문`, tone: 'muted' };
  }
  return { label: `${days}일 전 방문`, tone: 'sky' };
}

export function computeInsights(
  restaurants: Restaurant[],
  visits: VisitRecord[],
  mode: RecommendMode = 'balanced'
): RestaurantInsight[] {
  const visitsByRestaurant = new Map<string, VisitRecord[]>();
  for (const v of visits) {
    const arr = visitsByRestaurant.get(v.restaurantId) ?? [];
    arr.push(v);
    visitsByRestaurant.set(v.restaurantId, arr);
  }

  const raw = restaurants.map((restaurant) => {
    const list = (visitsByRestaurant.get(restaurant.id) ?? []).slice().sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
    const lastVisit = list[0] ?? null;
    const daysSinceLastVisit = lastVisit ? diffDaysFromToday(lastVisit.date) : null;
    const rated = list.filter((v) => typeof v.rating === 'number' && v.rating > 0);
    const avgRating =
      rated.length > 0
        ? Math.round((rated.reduce((sum, v) => sum + (v.rating ?? 0), 0) / rated.length) * 10) /
          10
        : null;

    const recentMenus = Array.from(
      new Set(list.map((v) => v.menu.trim()).filter(Boolean))
    ).slice(0, 4);

    const baseWeight = Math.min(5, Math.max(1, restaurant.weight || 3));
    const recency = getRecencyMultiplier(daysSinceLastVisit);
    const favoriteBonus = restaurant.favorite ? 1.15 : 1.0;

    let effectiveWeight = 1;
    if (mode === 'random') {
      effectiveWeight = 1;
    } else if (mode === 'favorite') {
      effectiveWeight = baseWeight * favoriteBonus;
    } else if (mode === 'long_time') {
      effectiveWeight = Math.pow(recency, 1.35) * (0.85 + baseWeight * 0.08);
    } else {
      // balanced
      effectiveWeight = baseWeight * recency * favoriteBonus;
    }

    const roundedWeight = Math.max(0.1, Math.round(effectiveWeight * 100) / 100);
    const { label, tone } = buildReason(daysSinceLastVisit, Boolean(restaurant.favorite), mode);

    return {
      restaurant,
      visitCount: list.length,
      lastVisit,
      daysSinceLastVisit,
      avgRating,
      recentMenus,
      effectiveWeight: roundedWeight,
      probability: 0,
      reasonLabel: label,
      reasonTone: tone,
    };
  });

  const totalWeight = raw.reduce((sum, item) => sum + item.effectiveWeight, 0);
  return raw.map((item) => ({
    ...item,
    probability:
      totalWeight > 0 ? Math.round((item.effectiveWeight / totalWeight) * 1000) / 10 : 0,
  }));
}

export function pickWeightedIndex(insights: RestaurantInsight[]): number {
  if (insights.length === 0) return -1;
  const total = insights.reduce((sum, item) => sum + item.effectiveWeight, 0);
  if (total <= 0) return Math.floor(Math.random() * insights.length);
  let r = Math.random() * total;
  for (let i = 0; i < insights.length; i += 1) {
    r -= insights[i].effectiveWeight;
    if (r <= 0) return i;
  }
  return insights.length - 1;
}

const MENU_GROUPS_DEF: {
  id: string;
  label: string;
  keywords: string[];
  categories: string[];
}[] = [
  {
    id: 'soup',
    label: '국물 · 탕 · 보양',
    keywords: ['국물', '탕', '추어탕', '삼계탕', '국밥', '칼국수', '쌀국수', '해물탕', '매운탕', '보양'],
    categories: [],
  },
  {
    id: 'noodle',
    label: '면 요리',
    keywords: ['면', '칼국수', '쌀국수', '분짜', '짜장', '짬뽕', '파스타', '스파게티'],
    categories: ['분식/면'],
  },
  {
    id: 'seafood',
    label: '회 · 해산물',
    keywords: ['회', '해산물', '굴', '해물', '조개', '매운탕'],
    categories: ['회/해산물'],
  },
  {
    id: 'meat',
    label: '고기 · 구이',
    keywords: ['고기', '구이', '삼겹', '목살', '갈비', '소고기', '돼지'],
    categories: ['고기/구이'],
  },
  {
    id: 'global',
    label: '중식 · 양식 · 아시안',
    keywords: ['짜장', '짬뽕', '탕수육', '캐서롤', '파스타', '리조또', '쌀국수', '분짜', '월남쌈', '양식', '중식'],
    categories: ['중식', '양식', '베트남/아시안', '일식'],
  },
  {
    id: 'hansik',
    label: '든든한 한식 · 식사',
    keywords: ['정식', '돌솥밥', '볶음밥', '든든한 식사', '한식'],
    categories: ['한식'],
  },
];

export function buildMenuGroups(insights: RestaurantInsight[]): MenuRecommendationGroup[] {
  const result: MenuRecommendationGroup[] = [];

  for (const def of MENU_GROUPS_DEF) {
    const matched = insights.filter((insight) => {
      const { category, signatureMenus, tags } = insight.restaurant;
      if (def.categories.includes(category)) return true;
      const hay = [
        ...signatureMenus,
        ...tags,
        ...insight.recentMenus,
      ]
        .join(' ')
        .toLowerCase();
      return def.keywords.some((kw) => hay.includes(kw.toLowerCase()));
    });

    if (matched.length === 0) continue;

    result.push({
      menu: def.label,
      entries: matched.sort((a, b) => b.effectiveWeight - a.effectiveWeight),
    });
  }

  return result;
}
