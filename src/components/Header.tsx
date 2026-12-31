import { Download, Moon, Plus, Sun, Upload, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';

interface HeaderProps {
  totalVisits: number;
  onOpenAddRestaurant: () => void;
  onOpenAddVisit: () => void;
  onExport: () => void;
  onImport: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function Header({
  totalVisits,
  onOpenAddRestaurant,
  onOpenAddVisit,
  onExport,
  onImport,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > 48) return true;
        if (prev && y < 12) return false;
        return prev;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[0.625rem] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[0.6875rem] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md transition-[padding] duration-200 dark:border-neutral-800/80 dark:bg-neutral-950/95">
      <div
        className={`mx-auto flex max-w-7xl flex-col px-3 transition-all duration-200 sm:gap-1.5 sm:px-6 sm:py-3.5 ${
          isScrolled ? 'gap-0 py-1.5' : 'gap-1.5 py-2.5'
        }`}
      >
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              className={`shrink-0 transition-all duration-200 sm:h-9 sm:w-9 ${
                isScrolled ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            />
            <div className="flex min-w-0 items-center gap-2">
              <h1
                className={`truncate font-bold tracking-tight text-neutral-900 transition-all duration-200 sm:text-xl dark:text-neutral-50 ${
                  isScrolled ? 'text-sm' : 'text-base'
                }`}
              >
                AhnDine
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[0.6875rem] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                외식 · 맛집 아카이브
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onOpenAddVisit}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400/70 bg-amber-400/15 px-1.5 py-1 text-[0.625rem] font-semibold text-amber-800 transition hover:bg-amber-400/25 sm:px-2 sm:text-[0.6875rem] dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
              title="오늘 먹은 식사 기록하기"
            >
              <Utensils className="h-3 w-3" />
              <span>식사 기록</span>
            </button>

            <button
              type="button"
              onClick={onOpenAddRestaurant}
              className={compactBtnClass}
              title="새 맛집 추가"
            >
              <Plus className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">맛집 추가</span>
            </button>

            <button
              type="button"
              onClick={onExport}
              className={compactBtnClass}
              title="JSON 백업 내보내기"
              aria-label="백업 내보내기"
            >
              <Download className="h-3 w-3 text-sky-600 dark:text-sky-400" />
              <span className="hidden md:inline">백업</span>
            </button>

            <button
              type="button"
              onClick={onImport}
              className={compactBtnClass}
              title="JSON 백업 불러오기"
              aria-label="백업 불러오기"
            >
              <Upload className="h-3 w-3 text-cyan-600 dark:text-cyan-400" />
              <span className="hidden md:inline">복원</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className={compactBtnClass}
              title={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
              aria-label={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
            >
              {theme === 'dark' ? (
                <Sun className="h-3 w-3 text-amber-400" />
              ) : (
                <Moon className="h-3 w-3 text-neutral-700" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? '라이트' : '다크'}
              </span>
            </button>
          </div>
        </div>

        {/* Subtitle (collapses on mobile when scrolled) */}
        <div
          className={`flex items-center justify-between gap-3 ${
            isScrolled ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <p className="truncate text-[0.6875rem] text-neutral-500 sm:text-xs dark:text-neutral-400">
            우리집 주변 맛집 기록 · 메뉴별 추천 · 오늘의 룰렛
          </p>
          {totalVisits > 0 && (
            <span className="shrink-0 text-[0.6875rem] tabular-nums text-neutral-400 dark:text-neutral-500">
              누적 {totalVisits}회 기록
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
