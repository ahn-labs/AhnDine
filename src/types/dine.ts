export type FoodCategory =
  | '한식'
  | '일식'
  | '중식'
  | '양식'
  | '베트남/아시안'
  | '회/해산물'
  | '고기/구이'
  | '분식/면'
  | '기타';

export type PriceRange = '₩' | '₩₩' | '₩₩₩';

export type RecommendMode = 'balanced' | 'long_time' | 'favorite' | 'random';

export type ViewTab = 'archive' | 'menus' | 'roulette' | 'map' | 'history';

export interface Restaurant {
  id: string;
  name: string;
  category: FoodCategory;
  signatureMenus: string[];
  tags: string[];
  distanceNote: string;
  priceRange: PriceRange;
  /** 사용자 기본 선호도 가중치 (1~5) */
  weight: number;
  memo?: string;
  favorite?: boolean;
  lat?: number;
  lng?: number;
  address?: string;
  kakaoPlaceId?: string;
  image?: string;
  createdAt: string;
}

export interface VisitRecord {
  id: string;
  restaurantId: string;
  date: string; // YYYY-MM-DD
  menu: string;
  rating?: number; // 1~5
  memo?: string;
  createdAt: string;
}

export interface RestaurantInsight {
  restaurant: Restaurant;
  visitCount: number;
  lastVisit: VisitRecord | null;
  daysSinceLastVisit: number | null;
  avgRating: number | null;
  recentMenus: string[];
  effectiveWeight: number;
  probability: number; // 0~100
  reasonLabel: string;
  reasonTone: 'gold' | 'emerald' | 'sky' | 'muted';
}

export interface MenuRecommendationGroup {
  menu: string;
  entries: RestaurantInsight[];
}

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  restaurants: Restaurant[];
  visits: VisitRecord[];
}
