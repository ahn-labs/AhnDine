import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_STYLE } from '../data/seedRestaurants';
import type { Restaurant, VisitRecord } from '../types/dine';
import { getTodayISO } from '../utils/recommend';

interface HistoryViewProps {
  visits: VisitRecord[];
  restaurants: Restaurant[];
  onAddVisit: (presetDate?: string) => void;
  onDeleteVisit: (id: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function buildCalendarDays(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: { dateStr: string; day: number; inMonth: boolean; weekday: number }[] = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const day = daysInPrevMonth - i;
    const prevDate = new Date(year, monthIndex - 1, day);
    const dateStr = `${prevDate.getFullYear()}-${pad2(prevDate.getMonth() + 1)}-${pad2(day)}`;
    cells.push({ dateStr, day, inMonth: false, weekday: cells.length % 7 });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
    cells.push({ dateStr, day, inMonth: true, weekday: cells.length % 7 });
  }

  while (cells.length % 7 !== 0) {
    const day = cells.length - (startWeekday + daysInMonth) + 1;
    const nextDate = new Date(year, monthIndex + 1, day);
    const dateStr = `${nextDate.getFullYear()}-${pad2(nextDate.getMonth() + 1)}-${pad2(day)}`;
    cells.push({ dateStr, day, inMonth: false, weekday: cells.length % 7 });
  }

  return cells;
}

export function HistoryView({
  visits,
  restaurants,
  onAddVisit,
  onDeleteVisit,
}: HistoryViewProps) {
  const todayISO = getTodayISO();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);

  const restaurantMap = useMemo(
    () => new Map(restaurants.map((r) => [r.id, r])),
    [restaurants]
  );

  const sortedVisits = useMemo(
    () =>
      visits.slice().sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [visits]
  );

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, VisitRecord[]>();
    for (const v of sortedVisits) {
      const month = v.date.slice(0, 7);
      const list = map.get(month) ?? [];
      list.push(v);
      map.set(month, list);
    }
    return Array.from(map.entries());
  }, [sortedVisits]);

  const visitsByDate = useMemo(() => {
    const map = new Map<string, VisitRecord[]>();
    for (const v of sortedVisits) {
      const list = map.get(v.date) ?? [];
      list.push(v);
      map.set(v.date, list);
    }
    return map;
  }, [sortedVisits]);

  const calendarCells = useMemo(
    () => buildCalendarDays(calCursor.year, calCursor.month),
    [calCursor]
  );

  const selectedDayVisits = visitsByDate.get(selectedDate) ?? [];

  const moveMonth = (delta: number) => {
    setCalCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const goToday = () => {
    const now = new Date();
    setCalCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(todayISO);
  };

  const monthPrefix = `${calCursor.year}-${pad2(calCursor.month + 1)}`;
  const monthVisitCount = useMemo(
    () => sortedVisits.filter((v) => v.date.startsWith(monthPrefix)).length,
    [sortedVisits, monthPrefix]
  );

  const renderVisitRow = (v: VisitRecord) => {
    const rest = restaurantMap.get(v.restaurantId);
    const catStyle = rest ? CATEGORY_STYLE[rest.category] : CATEGORY_STYLE['기타'];
    return (
      <div
        key={v.id}
        className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800/90 dark:bg-neutral-900/80"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tabular-nums text-neutral-400">
              {v.date}
            </span>
            <span className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
              {rest?.name ?? '삭제된 식당'}
            </span>
            {rest && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.625rem] font-medium ${catStyle.badge}`}
              >
                {rest.category}
              </span>
            )}
            <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              {v.menu}
            </span>
            {typeof v.rating === 'number' && v.rating > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                <Star className="h-3 w-3 fill-current" />
                {v.rating}
              </span>
            )}
          </div>
          {v.memo && (
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {v.memo}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDeleteVisit(v.id)}
          className="shrink-0 rounded-md p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
          title="기록 삭제"
          aria-label="기록 삭제"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-900/70">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
            식사 기록 타임라인
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            달력 또는 리스트로 언제 어디서 무엇을 먹었는지 한눈에 확인하세요.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 dark:border-neutral-700 dark:bg-neutral-950">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'calendar'
                  ? 'bg-white text-amber-800 shadow-xs dark:bg-neutral-800 dark:text-amber-300'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              달력
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-white text-amber-800 shadow-xs dark:bg-neutral-800 dark:text-amber-300'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              리스트
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddVisit(viewMode === 'calendar' ? selectedDate : undefined)}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-amber-400/70 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-400/25 dark:border-amber-400/40 dark:text-amber-200"
          >
            <Plus className="h-3.5 w-3.5" />
            식사 기록 추가
          </button>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900/80">
            {/* Calendar Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-neutral-900 sm:text-base dark:text-neutral-50">
                  {calCursor.year}년 {calCursor.month + 1}월
                </h3>
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                  {monthVisitCount}회 외식
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveMonth(-1)}
                  className="rounded-md border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  aria-label="이전 달"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className="rounded-md border border-neutral-200 px-2 py-1 text-[0.6875rem] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  오늘
                </button>
                <button
                  type="button"
                  onClick={() => moveMonth(1)}
                  className="rounded-md border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  aria-label="다음 달"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950/60">
              {WEEKDAYS.map((day, i) => (
                <div
                  key={day}
                  className={`py-2 text-center text-[0.6875rem] font-bold ${
                    i === 0
                      ? 'text-rose-500 dark:text-rose-400'
                      : i === 6
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7">
              {calendarCells.map((cell) => {
                const dayVisits = visitsByDate.get(cell.dateStr) ?? [];
                const isToday = cell.dateStr === todayISO;
                const isSelected = cell.dateStr === selectedDate;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`flex min-h-[76px] flex-col items-start border-r border-b border-neutral-100 p-1.5 text-left transition sm:min-h-[92px] sm:p-2 dark:border-neutral-800/70 ${
                      isSelected
                        ? 'bg-amber-50/90 ring-1 ring-inset ring-amber-400 dark:bg-amber-400/12'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                    } ${!cell.inMonth ? 'opacity-40' : ''}`}
                  >
                    <span
                      className={`mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.6875rem] font-bold tabular-nums ${
                        isToday
                          ? 'bg-amber-400 text-neutral-950'
                          : cell.weekday === 0
                            ? 'text-rose-500 dark:text-rose-400'
                            : cell.weekday === 6
                              ? 'text-sky-600 dark:text-sky-400'
                              : 'text-neutral-700 dark:text-neutral-200'
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="w-full space-y-0.5 overflow-hidden">
                      {dayVisits.slice(0, 2).map((v) => {
                        const rest = restaurantMap.get(v.restaurantId);
                        const dot = rest
                          ? CATEGORY_STYLE[rest.category].dot
                          : 'bg-neutral-400';
                        return (
                          <div
                            key={v.id}
                            className="flex items-center gap-1 rounded bg-neutral-100 px-1 py-0.5 text-[0.625rem] font-semibold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                          >
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                            <span className="truncate">{rest?.name ?? '삭제됨'}</span>
                          </div>
                        );
                      })}
                      {dayVisits.length > 2 && (
                        <div className="px-1 text-[0.625rem] font-semibold text-amber-700 dark:text-amber-300">
                          +{dayVisits.length - 2}건
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Detail */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
                {selectedDate} 기록 ({selectedDayVisits.length}건)
              </h3>
              <button
                type="button"
                onClick={() => onAddVisit(selectedDate)}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-400/15 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-800 transition hover:bg-amber-400/25 dark:border-amber-400/40 dark:text-amber-200"
              >
                <Plus className="h-3 w-3" />이 날짜에 기록 추가
              </button>
            </div>

            {selectedDayVisits.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 py-8 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                이 날짜에 기록된 외식이 없습니다.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDayVisits.map((v) => renderVisitRow(v))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' &&
        (groupedByMonth.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 py-14 text-center dark:border-neutral-800">
            <Calendar className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
              아직 기록된 외식이 없습니다.
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              첫 식사를 기록하면 방문 경과일에 따른 추천 가중치가 자동으로 계산됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedByMonth.map(([month, records]) => (
              <section key={month} className="space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold tracking-wide text-amber-700 dark:text-amber-300">
                    {month}
                  </h3>
                  <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                  <span className="text-[0.6875rem] tabular-nums text-neutral-400">
                    {records.length}회
                  </span>
                </div>
                <div className="space-y-2">{records.map((v) => renderVisitRow(v))}</div>
              </section>
            ))}
          </div>
        ))}
    </div>
  );
}
