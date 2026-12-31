import { Star, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useBackClose } from '../hooks/useBackClose';
import type { Restaurant } from '../types/dine';
import { getTodayISO } from '../utils/recommend';

interface VisitModalProps {
  restaurants: Restaurant[];
  initialRestaurantId?: string;
  initialMenu?: string;
  initialDate?: string;
  onClose: () => void;
  onSave: (visit: {
    restaurantId: string;
    date: string;
    menu: string;
    rating?: number;
    memo?: string;
  }) => void;
}

export function VisitModal({
  restaurants,
  initialRestaurantId,
  initialMenu,
  initialDate,
  onClose,
  onSave,
}: VisitModalProps) {
  const [restaurantId, setRestaurantId] = useState(
    initialRestaurantId || restaurants[0]?.id || ''
  );
  const [date, setDate] = useState(initialDate || getTodayISO());
  const selectedRestaurant = restaurants.find((r) => r.id === restaurantId);
  const [menu, setMenu] = useState(
    initialMenu || selectedRestaurant?.signatureMenus[0] || ''
  );
  const [rating, setRating] = useState(0);
  const [memo, setMemo] = useState('');

  useBackClose(true, onClose);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!restaurantId) return;
    onSave({
      restaurantId,
      date: date || getTodayISO(),
      menu: menu.trim() || selectedRestaurant?.signatureMenus[0] || '식사',
      rating: rating > 0 ? rating : undefined,
      memo: memo.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-50">
            식사 기록 남기기
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                식당 선택
              </span>
              <select
                value={restaurantId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setRestaurantId(nextId);
                  const next = restaurants.find((r) => r.id === nextId);
                  if (next?.signatureMenus[0]) setMenu(next.signatureMenus[0]);
                }}
                className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                방문 날짜
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              />
            </label>
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              먹은 메뉴
            </span>
            <input
              type="text"
              value={menu}
              onChange={(e) => setMenu(e.target.value)}
              placeholder="메뉴명을 직접 입력하거나 아래에서 선택"
              className="mb-2 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
            />
            {selectedRestaurant && selectedRestaurant.signatureMenus.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedRestaurant.signatureMenus.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMenu(m)}
                    className={`rounded-md border px-2 py-0.5 text-xs transition ${
                      menu === m
                        ? 'border-amber-400 bg-amber-400/20 font-semibold text-amber-800 dark:text-amber-200'
                        : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              만족도 (선택)
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating((prev) => (prev === n ? 0 : n))}
                  className="rounded-md p-1 transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Star
                    className={`h-5 w-5 ${
                      n <= rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-neutral-300 dark:text-neutral-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              한줄 메모 (선택)
            </span>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 파전 바삭하고 맛있었음!"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              취소
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-neutral-950 hover:bg-amber-300"
            >
              기록 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
