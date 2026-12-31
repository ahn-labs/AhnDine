import { Clock, MapPin, Pencil, Star, UtensilsCrossed } from 'lucide-react';
import { CATEGORY_STYLE } from '../data/seedRestaurants';
import type { RestaurantInsight } from '../types/dine';
import { formatRelativeVisit } from '../utils/recommend';

interface RestaurantCardProps {
  insight: RestaurantInsight;
  onLogVisit: (restaurantId: string, presetMenu?: string) => void;
  onEdit: (restaurantId: string) => void;
  onToggleFavorite: (restaurantId: string) => void;
}

const REASON_STYLE: Record<RestaurantInsight['reasonTone'], string> = {
  gold: 'border-amber-300/80 bg-amber-50/95 text-amber-800 dark:border-amber-400/40 dark:bg-neutral-950/75 dark:text-amber-300',
  emerald:
    'border-emerald-300/80 bg-emerald-50/95 text-emerald-800 dark:border-emerald-400/35 dark:bg-neutral-950/75 dark:text-emerald-300',
  sky: 'border-sky-300/80 bg-sky-50/95 text-sky-800 dark:border-sky-400/35 dark:bg-neutral-950/75 dark:text-sky-300',
  muted:
    'border-neutral-200/90 bg-neutral-100/95 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-950/75 dark:text-neutral-400',
};

export function RestaurantCard({
  insight,
  onLogVisit,
  onEdit,
  onToggleFavorite,
}: RestaurantCardProps) {
  const {
    restaurant,
    visitCount,
    lastVisit,
    daysSinceLastVisit,
    avgRating,
    reasonLabel,
    reasonTone,
  } = insight;
  const catStyle = CATEGORY_STYLE[restaurant.category];
  const imgSrc = restaurant.image
    ? restaurant.image.startsWith('http') || restaurant.image.startsWith('data:')
      ? restaurant.image
      : `${import.meta.env.BASE_URL}${restaurant.image.replace(/^\/+/, '')}`
    : null;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition hover:border-amber-400/60 hover:shadow-md dark:border-neutral-800/90 dark:bg-neutral-900/80 dark:hover:border-amber-400/45">
      <div>
        {/* Representative menu photo */}
        {imgSrc && (
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-950">
            <img
              src={imgSrc}
              alt={`${restaurant.name} 대표 메뉴`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

            {/* Top badges over photo */}
            <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium backdrop-blur-xs ${catStyle.badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`} />
                  {restaurant.category}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium backdrop-blur-xs ${REASON_STYLE[reasonTone]}`}
                >
                  {reasonLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onToggleFavorite(restaurant.id)}
                className="rounded-full bg-black/45 p-1.5 text-neutral-200 backdrop-blur-xs transition hover:bg-black/65 hover:text-amber-300"
                title={restaurant.favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    restaurant.favorite ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
              </button>
            </div>

            <h3 className="absolute right-3 bottom-2.5 left-3 truncate text-lg font-bold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
              {restaurant.name}
            </h3>
          </div>
        )}

        <div className="p-4">
          {!imgSrc && (
            <>
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium ${catStyle.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`} />
                    {restaurant.category}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium ${REASON_STYLE[reasonTone]}`}
                  >
                    {reasonLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(restaurant.id)}
                  className="rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-amber-500 dark:hover:bg-neutral-800 dark:hover:text-amber-300"
                  title={restaurant.favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                >
                  <Star
                    className={`h-4 w-4 ${
                      restaurant.favorite ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                </button>
              </div>
              <div className="mb-2">
                <h3 className="truncate text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
                  {restaurant.name}
                </h3>
              </div>
            </>
          )}

          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {restaurant.address || restaurant.distanceNote || '위치 미입력'}
            </span>
            <span>{restaurant.priceRange}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              {formatRelativeVisit(daysSinceLastVisit)}
            </span>
            {avgRating !== null && (
              <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-300">
                <Star className="h-3 w-3 fill-current" />
                {avgRating.toFixed(1)}
              </span>
            )}
          </div>

          {/* Last eaten info */}
          {lastVisit && (
            <div className="mb-3 rounded-lg border border-neutral-200/80 bg-neutral-50 px-2.5 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-950/60">
              <span className="text-neutral-500 dark:text-neutral-400">최근 식사: </span>
              <strong className="font-semibold text-neutral-800 dark:text-neutral-100">
                {lastVisit.menu}
              </strong>
              <span className="ml-1.5 text-[0.6875rem] tabular-nums text-neutral-400">
                ({lastVisit.date}) · 누적 {visitCount}회
              </span>
            </div>
          )}

          {/* Signature Menus */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {restaurant.signatureMenus.map((menu) => (
              <button
                key={menu}
                type="button"
                onClick={() => onLogVisit(restaurant.id, menu)}
                title={`"${menu}" 먹은 기록 남기기`}
                className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[0.6875rem] font-medium text-neutral-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-800 dark:border-neutral-700/80 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:border-amber-400/60 dark:hover:bg-amber-400/15 dark:hover:text-amber-200"
              >
                {menu}
              </button>
            ))}
          </div>

          {restaurant.memo && (
            <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              {restaurant.memo}
            </p>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-end gap-1.5 border-t border-neutral-100 px-4 py-3 dark:border-neutral-800/80">
        <button
          type="button"
          onClick={() => onEdit(restaurant.id)}
          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-[0.6875rem] font-medium text-neutral-600 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
        >
          <Pencil className="h-3 w-3" />
          편집
        </button>
        <button
          type="button"
          onClick={() => onLogVisit(restaurant.id)}
          className="inline-flex items-center gap-1 rounded-md border border-amber-400/70 bg-amber-400/15 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-800 transition hover:bg-amber-400/25 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
        >
          <UtensilsCrossed className="h-3 w-3" />
          기록
        </button>
      </div>
    </article>
  );
}
