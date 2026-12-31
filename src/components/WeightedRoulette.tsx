import { Dices, RefreshCw, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_STYLE, FOOD_CATEGORIES } from '../data/seedRestaurants';
import type {
  FoodCategory,
  RecommendMode,
  RestaurantInsight,
} from '../types/dine';
import { formatRelativeVisit, pickWeightedIndex } from '../utils/recommend';

interface WeightedRouletteProps {
  insights: RestaurantInsight[];
  mode: RecommendMode;
  onModeChange: (mode: RecommendMode) => void;
  onLogVisit: (restaurantId: string, presetMenu?: string) => void;
}

const MODE_OPTIONS: { id: RecommendMode; label: string; desc: string }[] = [
  { id: 'balanced', label: '균형 추천', desc: '오래 안 간 곳을 자연스럽게 우선' },
  { id: 'long_time', label: '오래 안 간 곳', desc: '안 간 지 오래된 식당 중심' },
  { id: 'favorite', label: '즐겨찾기 우선', desc: '자주 찾는 맛집 중심' },
  { id: 'random', label: '완전 랜덤', desc: '모든 후보 식당 동일하게 추첨' },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  if (endAngle - startAngle >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function WeightedRoulette({
  insights,
  mode,
  onModeChange,
  onLogVisit,
}: WeightedRouletteProps) {
  const [selectedCategories, setSelectedCategories] = useState<FoodCategory[]>([]);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<RestaurantInsight | null>(null);

  const candidates = useMemo(() => {
    const filtered =
      selectedCategories.length === 0
        ? insights
        : insights.filter((i) => selectedCategories.includes(i.restaurant.category));

    const total = filtered.reduce((sum, i) => sum + i.effectiveWeight, 0);
    return filtered.map((item) => ({
      ...item,
      probability: total > 0 ? (item.effectiveWeight / total) * 100 : 0,
    }));
  }, [insights, selectedCategories]);

  const slices = useMemo(() => {
    let cursor = 0;
    return candidates.map((item, idx) => {
      const span = (item.probability / 100) * 360;
      const start = cursor;
      const end = cursor + span;
      cursor = end;
      return {
        item,
        start,
        end,
        mid: (start + end) / 2,
        color:
          CATEGORY_STYLE[item.restaurant.category]?.wheel ??
          ['#d4a63c', '#10b981', '#38bdf8', '#f43f5e'][idx % 4],
      };
    });
  }, [candidates]);

  const toggleCategory = (cat: FoodCategory) => {
    setWinner(null);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const availableCategories = useMemo(() => {
    const set = new Set(insights.map((i) => i.restaurant.category));
    return FOOD_CATEGORIES.filter((c) => set.has(c));
  }, [insights]);

  const handleSpin = () => {
    if (isSpinning || candidates.length === 0) return;
    const winIdx = pickWeightedIndex(candidates);
    const slice = slices[winIdx];
    const span = slice.end - slice.start;
    const jitter = (Math.random() - 0.5) * Math.min(span * 0.6, 20);
    const targetAngle = slice.mid + jitter;
    const desiredMod = (360 - ((targetAngle % 360) + 360) % 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;

    setIsSpinning(true);
    setWinner(null);
    setRotation(nextRotation);

    window.setTimeout(() => {
      setIsSpinning(false);
      setWinner(candidates[winIdx]);
    }, 3600);
  };

  return (
    <div className="space-y-4">
      {/* Mode selector */}
      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/70">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
              오늘의 룰렛
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              오래 방문하지 않은 곳일수록 자연스럽게 더 잘 나오도록 추천합니다.
            </p>
          </div>
        </div>

        <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setWinner(null);
                  onModeChange(opt.id);
                }}
                className={`rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? 'border-amber-400 bg-amber-50 dark:border-amber-400/70 dark:bg-amber-400/12'
                    : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950/60 dark:hover:border-neutral-700'
                }`}
              >
                <div
                  className={`text-xs font-bold ${
                    active
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-neutral-800 dark:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </div>
                <div className="mt-0.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Category filter chips */}
        {availableCategories.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[0.6875rem] text-neutral-400">후보 필터:</span>
            <button
              type="button"
              onClick={() => {
                setWinner(null);
                setSelectedCategories([]);
              }}
              className={`rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium transition ${
                selectedCategories.length === 0
                  ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
              }`}
            >
              전체 ({insights.length})
            </button>
            {availableCategories.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium transition ${
                    active
                      ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main grid: wheel + breakdown */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Wheel */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-6 dark:border-neutral-800 dark:bg-neutral-900/80">
          {candidates.length === 0 ? (
            <div className="py-16 text-sm text-neutral-500 dark:text-neutral-400">
              선택된 후보 식당이 없습니다.
            </div>
          ) : (
            <>
              <div className="relative mb-5 h-72 w-72 sm:h-80 sm:w-80">
                {/* Pointer */}
                <div
                  className="pointer-events-none absolute -top-2.5 left-1/2 z-10 -translate-x-1/2"
                  aria-hidden="true"
                >
                  <div className="h-0 w-0 border-x-[10px] border-t-[18px] border-x-transparent border-t-amber-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" />
                </div>

                {/* SVG Wheel */}
                <div
                  className="h-full w-full rounded-full border-4 border-neutral-800 shadow-xl dark:border-amber-400/40"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: isSpinning
                      ? 'transform 3.5s cubic-bezier(0.16, 0.88, 0.22, 1)'
                      : 'none',
                  }}
                >
                  <svg viewBox="0 0 320 320" className="h-full w-full rounded-full">
                    {slices.map(({ item, start, end, mid, color }) => {
                      const span = end - start;
                      const labelPos = polarToCartesian(160, 160, 100, mid);
                      const showLabel = span >= 20;
                      const name =
                        item.restaurant.name.length > 7
                          ? `${item.restaurant.name.slice(0, 6)}…`
                          : item.restaurant.name;
                      return (
                        <g key={item.restaurant.id}>
                          <path
                            d={describeSlice(160, 160, 158, start, end)}
                            fill={color}
                            stroke="#0b0c10"
                            strokeWidth="2"
                            opacity="0.92"
                          />
                          {showLabel && (
                            <text
                              x={labelPos.x}
                              y={labelPos.y}
                              fill="#0b0c10"
                              fontSize={span < 35 ? '11' : '13'}
                              fontWeight="800"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                            >
                              {name}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    {/* Center hub */}
                    <circle
                      cx="160"
                      cy="160"
                      r="22"
                      fill="#14161d"
                      stroke="#e5c158"
                      strokeWidth="3"
                    />
                    <text
                      x="160"
                      y="161"
                      fill="#e5c158"
                      fontSize="9"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      DINE
                    </text>
                  </svg>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || candidates.length === 0}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400 bg-amber-400 px-6 py-2.5 text-sm font-bold text-neutral-950 shadow-md transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSpinning ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    고르는 중…
                  </>
                ) : (
                  <>
                    <Dices className="h-4 w-4" />
                    {winner ? '다시 돌리기' : '룰렛 돌리기'}
                  </>
                )}
              </button>
            </>
          )}
        </div>

        {/* Result + Live probability list */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          {winner && (
            <div className="animate-fade-up rounded-xl border-2 border-amber-400/80 bg-gradient-to-br from-amber-50 to-white p-5 shadow-md dark:from-amber-400/15 dark:via-neutral-900 dark:to-neutral-900">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Sparkles className="h-4 w-4" />
                오늘의 당첨 맛집
              </div>
              <div className="mb-2">
                <h3 className="text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50">
                  {winner.restaurant.name}
                </h3>
              </div>
              <p className="mb-3 text-xs text-neutral-600 dark:text-neutral-300">
                {winner.reasonLabel} · {formatRelativeVisit(winner.daysSinceLastVisit)}
              </p>

              <div className="mb-4 flex flex-wrap gap-1.5">
                {winner.restaurant.signatureMenus.map((menu) => (
                  <button
                    key={menu}
                    type="button"
                    onClick={() => onLogVisit(winner.restaurant.id, menu)}
                    className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-neutral-950/60 dark:text-amber-200 dark:hover:bg-amber-400/20"
                  >
                    {menu} 기록
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onLogVisit(winner.restaurant.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-neutral-950 transition hover:bg-amber-300"
              >
                <UtensilsCrossed className="h-4 w-4" />
                오늘 {winner.restaurant.name} 먹기 (기록)
              </button>
            </div>
          )}

          <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/80">
            <h3 className="mb-3 text-sm font-bold text-neutral-900 dark:text-neutral-50">
              함께 들어간 후보 ({candidates.length}곳)
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {candidates
                .slice()
                .sort((a, b) => b.effectiveWeight - a.effectiveWeight)
                .map((item) => {
                  const color = CATEGORY_STYLE[item.restaurant.category]?.wheel ?? '#d4a63c';
                  return (
                    <div
                      key={item.restaurant.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-950/60"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate font-semibold text-neutral-800 dark:text-neutral-100">
                          {item.restaurant.name}
                        </span>
                      </div>
                      <span className="shrink-0 text-[0.6875rem] text-neutral-400">
                        {formatRelativeVisit(item.daysSinceLastVisit)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
