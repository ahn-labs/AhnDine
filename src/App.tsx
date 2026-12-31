import {
  Dices,
  History,
  LayoutGrid,
  MapPin,
  Search,
  Sparkles,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { MapView } from './components/MapView';
import { MenuRecommendView } from './components/MenuRecommendView';
import { RestaurantCard } from './components/RestaurantCard';
import { RestaurantModal } from './components/RestaurantModal';
import { VisitModal } from './components/VisitModal';
import { WeightedRoulette } from './components/WeightedRoulette';
import { FOOD_CATEGORIES } from './data/seedRestaurants';
import { useDineStore } from './hooks/useDineStore';
import type {
  ExportPayload,
  FoodCategory,
  RecommendMode,
  Restaurant,
  ViewTab,
} from './types/dine';
import {
  buildMenuGroups,
  computeInsights,
  formatRelativeVisit,
  getTodayISO,
} from './utils/recommend';

type SortKey = 'recommend' | 'oldest' | 'name';

const THEME_KEY = 'ahndine:theme:v1';

const TABS: { id: ViewTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'archive', label: '맛집 아카이브', icon: LayoutGrid },
  { id: 'menus', label: '메뉴별 추천', icon: Utensils },
  { id: 'roulette', label: '오늘의 룰렛', icon: Dices },
  { id: 'map', label: '주변 지도', icon: MapPin },
  { id: 'history', label: '식사 기록', icon: History },
];

export default function App() {
  const {
    restaurants,
    visits,
    upsertRestaurant,
    deleteRestaurant,
    toggleFavorite,
    addVisit,
    deleteVisit,
    exportData,
    importData,
  } = useDineStore();

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [tab, setTab] = useState<ViewTab>('archive');
  const [mode, setMode] = useState<RecommendMode>('balanced');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FoodCategory | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('recommend');

  const [restaurantModal, setRestaurantModal] = useState<{
    open: boolean;
    editing: Restaurant | null;
  }>({ open: false, editing: null });

  const [visitModal, setVisitModal] = useState<{
    open: boolean;
    restaurantId?: string;
    menu?: string;
    date?: string;
  }>({ open: false });

  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    const id = window.setTimeout(() => root.classList.remove('theme-switching'), 40);
    return () => window.clearTimeout(id);
  }, [theme]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const insights = useMemo(
    () => computeInsights(restaurants, visits, mode),
    [restaurants, visits, mode]
  );

  const topPicks = useMemo(
    () =>
      insights
        .slice()
        .sort((a, b) => b.effectiveWeight - a.effectiveWeight)
        .slice(0, 3),
    [insights]
  );

  const filteredInsights = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = insights.filter((i) => {
      if (categoryFilter !== 'ALL' && i.restaurant.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        i.restaurant.name.toLowerCase().includes(q) ||
        i.restaurant.category.toLowerCase().includes(q) ||
        i.restaurant.signatureMenus.some((m) => m.toLowerCase().includes(q)) ||
        i.restaurant.tags.some((t) => t.toLowerCase().includes(q)) ||
        (i.restaurant.memo ?? '').toLowerCase().includes(q)
      );
    });

    return list.slice().sort((a, b) => {
      if (sortBy === 'recommend') return b.effectiveWeight - a.effectiveWeight;
      if (sortBy === 'name') {
        return a.restaurant.name.localeCompare(b.restaurant.name, 'ko');
      }
      // oldest first (never visited first)
      const da = a.daysSinceLastVisit ?? Number.MAX_SAFE_INTEGER;
      const db = b.daysSinceLastVisit ?? Number.MAX_SAFE_INTEGER;
      return db - da;
    });
  }, [insights, search, categoryFilter, sortBy]);

  const menuGroups = useMemo(() => buildMenuGroups(insights), [insights]);

  const usedCategories = useMemo(() => {
    const set = new Set(restaurants.map((r) => r.category));
    return FOOD_CATEGORIES.filter((c) => set.has(c));
  }, [restaurants]);

  const handleExport = () => {
    const payload = exportData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ahndine-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('백업 JSON 파일을 저장했습니다.');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExportPayload;
        importData(parsed);
        showToast('백업 데이터를 복원했습니다.');
      } catch (err) {
        showToast(err instanceof Error ? err.message : '파일을 읽을 수 없습니다.');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const openLogVisit = (restaurantId?: string, menu?: string, date?: string) => {
    setVisitModal({ open: true, restaurantId, menu, date });
  };

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        totalVisits={visits.length}
        onOpenAddRestaurant={() => setRestaurantModal({ open: true, editing: null })}
        onOpenAddVisit={() => openLogVisit()}
        onExport={handleExport}
        onImport={() => fileInputRef.current?.click()}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">
        {/* View Tabs */}
        <nav className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto border-b border-neutral-200 pb-3 dark:border-neutral-800/80">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:text-[0.8125rem] ${
                  active
                    ? 'border-amber-400/70 bg-amber-400/15 text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200'
                    : 'border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Archive View */}
        {tab === 'archive' && (
          <div className="space-y-5">
            {/* Today's Top 3 Recommendation Strip */}
            {topPicks.length > 0 && (
              <section className="rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-50 via-white to-neutral-50 p-4 dark:border-amber-500/25 dark:from-amber-500/10 dark:via-neutral-900/90 dark:to-neutral-900">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                    <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
                      이번엔 여기 어때요? 추천 TOP {topPicks.length}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('roulette')}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-400/15 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-800 transition hover:bg-amber-400/25 dark:text-amber-200"
                  >
                    <Dices className="h-3 w-3" />
                    룰렛 돌리기
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {topPicks.map((pick, idx) => (
                    <div
                      key={pick.restaurant.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200/80 bg-white/90 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-950/70"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-[0.6875rem] font-bold text-amber-800 dark:text-amber-300">
                            {idx + 1}
                          </span>
                          <span className="truncate text-sm font-bold text-neutral-900 dark:text-neutral-50">
                            {pick.restaurant.name}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
                          {pick.reasonLabel} · {formatRelativeVisit(pick.daysSinceLastVisit)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openLogVisit(pick.restaurant.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400 px-2 py-1 text-[0.6875rem] font-bold text-neutral-950 transition hover:bg-amber-300"
                      >
                        <UtensilsCrossed className="h-3 w-3" />
                        결정
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Filter Bar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="식당명, 메뉴, 태그 검색…"
                  className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pr-3 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-amber-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('ALL')}
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium transition ${
                      categoryFilter === 'ALL'
                        ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                        : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                    }`}
                  >
                    전체
                  </button>
                  {usedCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium transition ${
                        categoryFilter === cat
                          ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                          : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[0.6875rem] font-medium text-neutral-700 focus:border-amber-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <option value="recommend">추천순</option>
                  <option value="oldest">오래 안 간 순</option>
                  <option value="name">이름순</option>
                </select>
              </div>
            </div>

            {/* Cards Grid */}
            {filteredInsights.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 py-14 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                조건에 맞는 맛집이 없습니다.
              </div>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredInsights.map((insight) => (
                  <RestaurantCard
                    key={insight.restaurant.id}
                    insight={insight}
                    onLogVisit={(id, menu) => openLogVisit(id, menu)}
                    onEdit={(id) => {
                      const found = restaurants.find((r) => r.id === id) ?? null;
                      setRestaurantModal({ open: true, editing: found });
                    }}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Menu Recommendation View */}
        {tab === 'menus' && (
          <MenuRecommendView
            groups={menuGroups}
            onLogVisit={(id, menu) => openLogVisit(id, menu)}
          />
        )}

        {/* Weighted Roulette View */}
        {tab === 'roulette' && (
          <WeightedRoulette
            insights={insights}
            mode={mode}
            onModeChange={setMode}
            onLogVisit={(id, menu) => openLogVisit(id, menu)}
          />
        )}

        {/* Kakao Map View */}
        {tab === 'map' && (
          <MapView
            insights={insights}
            theme={theme}
            onLogVisit={(id, menu) => openLogVisit(id, menu)}
            onEditRestaurant={(id) => {
              const found = restaurants.find((r) => r.id === id) ?? null;
              setRestaurantModal({ open: true, editing: found });
            }}
            onUpdateRestaurant={(restaurant) => {
              upsertRestaurant(restaurant);
            }}
          />
        )}

        {/* Visit History View */}
        {tab === 'history' && (
          <HistoryView
            visits={visits}
            restaurants={restaurants}
            onAddVisit={(presetDate) => openLogVisit(undefined, undefined, presetDate)}
            onDeleteVisit={(id) => {
              deleteVisit(id);
              showToast('식사 기록을 삭제했습니다.');
            }}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200/80 py-4 text-center text-[0.6875rem] text-neutral-400 dark:border-neutral-900">
        AhnDine · AhnSeries (AhnCine · AhnTrip · AhnDine) · 모든 데이터는 브라우저에 자동 저장됩니다.
      </footer>

      {/* Modals */}
      {restaurantModal.open && (
        <RestaurantModal
          initial={restaurantModal.editing}
          onClose={() => setRestaurantModal({ open: false, editing: null })}
          onSave={(restaurant) => {
            upsertRestaurant(restaurant);
            showToast(
              restaurantModal.editing
                ? `"${restaurant.name}" 정보를 수정했습니다.`
                : `"${restaurant.name}" 맛집을 추가했습니다.`
            );
          }}
          onDelete={(id) => {
            deleteRestaurant(id);
            showToast('식당을 삭제했습니다.');
          }}
        />
      )}

      {visitModal.open && (
        <VisitModal
          restaurants={restaurants}
          initialRestaurantId={visitModal.restaurantId}
          initialMenu={visitModal.menu}
          initialDate={visitModal.date}
          onClose={() => setVisitModal({ open: false })}
          onSave={(visit) => {
            addVisit(visit);
            const name =
              restaurants.find((r) => r.id === visit.restaurantId)?.name ?? '식당';
            showToast(`${name} (${visit.menu}) 기록 완료!`);
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="animate-fade-up fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-400/50 bg-neutral-900 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg dark:bg-neutral-900">
          {toast}
        </div>
      )}
    </div>
  );
}
