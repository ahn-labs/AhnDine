import { Clock, Search, UtensilsCrossed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_STYLE } from '../data/seedRestaurants';
import type { MenuRecommendationGroup } from '../types/dine';
import { formatRelativeVisit } from '../utils/recommend';

interface MenuRecommendViewProps {
  groups: MenuRecommendationGroup[];
  onLogVisit: (restaurantId: string, presetMenu?: string) => void;
}

export function MenuRecommendView({ groups, onLogVisit }: MenuRecommendViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.menu.toLowerCase().includes(q) ||
        g.entries.some(
          (e) =>
            e.restaurant.name.toLowerCase().includes(q) ||
            e.restaurant.signatureMenus.some((m) => m.toLowerCase().includes(q))
        )
    );
  }, [groups, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-900/70">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
            메뉴별 추천 식당
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            지금 당기는 메뉴를 고르면 추천 가중치가 높은 순서대로 식당을 보여드립니다.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="메뉴 또는 식당 검색 (예: 칼국수)"
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 py-12 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          일치하는 메뉴가 없습니다.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((group) => (
            <div
              key={group.menu}
              className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800/90 dark:bg-neutral-900/80"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
                  {group.menu}
                </h3>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[0.6875rem] tabular-nums text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                  {group.entries.length}곳
                </span>
              </div>

              <div className="space-y-2">
                {group.entries.map((entry, idx) => {
                  const catStyle = CATEGORY_STYLE[entry.restaurant.category];
                  return (
                    <div
                      key={`${group.menu}-${entry.restaurant.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-950/60"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {idx === 0 && (
                            <span className="rounded bg-amber-400/20 px-1 py-0.5 text-[0.625rem] font-bold text-amber-700 dark:text-amber-300">
                              추천
                            </span>
                          )}
                          <span className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`} />
                          <span className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                            {entry.restaurant.name}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
                          <span className="truncate">
                            {entry.restaurant.signatureMenus
                              .filter((m) => !m.includes('편집 가능'))
                              .slice(0, 2)
                              .join(', ')}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {formatRelativeVisit(entry.daysSinceLastVisit)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLogVisit(entry.restaurant.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/60 bg-amber-400/15 px-2 py-1 text-[0.6875rem] font-semibold text-amber-800 transition hover:bg-amber-400/25 dark:border-amber-400/40 dark:text-amber-200"
                      >
                        <UtensilsCrossed className="h-3 w-3" />
                        먹기
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
