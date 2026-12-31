import { MapPin, Search, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { FOOD_CATEGORIES } from '../data/seedRestaurants';
import { useBackClose } from '../hooks/useBackClose';
import type { FoodCategory, PriceRange, Restaurant } from '../types/dine';
import {
  getKakaoAppKey,
  searchKakaoPlaces,
  type KakaoPlaceResult,
} from '../utils/kakaoMaps';
import { getTodayISO } from '../utils/recommend';

interface RestaurantModalProps {
  initial?: Restaurant | null;
  onClose: () => void;
  onSave: (restaurant: Restaurant) => void;
  onDelete?: (id: string) => void;
}

const PRICE_OPTIONS: PriceRange[] = ['₩', '₩₩', '₩₩₩'];

export function RestaurantModal({
  initial,
  onClose,
  onSave,
  onDelete,
}: RestaurantModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState<FoodCategory>(initial?.category ?? '한식');
  const [menusText, setMenusText] = useState(
    (initial?.signatureMenus ?? []).join(', ')
  );
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(', '));
  const [distanceNote, setDistanceNote] = useState(
    initial?.distanceNote ?? '우리집 부근'
  );
  const [priceRange, setPriceRange] = useState<PriceRange>(
    initial?.priceRange ?? '₩₩'
  );
  const weight = initial?.weight ?? 3;
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [favorite, setFavorite] = useState(Boolean(initial?.favorite));
  const [lat, setLat] = useState<number | undefined>(initial?.lat);
  const [lng, setLng] = useState<number | undefined>(initial?.lng);
  const [address, setAddress] = useState(initial?.address ?? '');
  const [kakaoPlaceId, setKakaoPlaceId] = useState(initial?.kakaoPlaceId ?? '');

  const [placeQuery, setPlaceQuery] = useState(initial?.name ?? '');
  const [placeResults, setPlaceResults] = useState<KakaoPlaceResult[]>([]);
  const [placeSearching, setPlaceSearching] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const kakaoAppKey = getKakaoAppKey();

  useBackClose(true, onClose);

  const handlePlaceSearch = async () => {
    const q = (placeQuery || name).trim();
    if (!q) return;
    if (!kakaoAppKey) {
      setPlaceError('VITE_KAKAO_MAP_APPKEY가 설정되지 않았습니다.');
      return;
    }
    setPlaceSearching(true);
    setPlaceError(null);
    try {
      const results = await searchKakaoPlaces(kakaoAppKey, q);
      setPlaceResults(results);
      if (results.length === 0) {
        setPlaceError('검색 결과가 없습니다. 동네 이름과 함께 검색해 보세요.');
      }
    } catch (err) {
      setPlaceError(
        err instanceof Error ? err.message : '카카오 장소 검색에 실패했습니다.'
      );
    } finally {
      setPlaceSearching(false);
    }
  };

  const applyPlace = (place: KakaoPlaceResult) => {
    setName(place.place_name);
    setLat(Number(place.y));
    setLng(Number(place.x));
    setAddress(place.road_address_name || place.address_name);
    setKakaoPlaceId(place.id);
    setPlaceResults([]);
    setPlaceError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const signatureMenus = menusText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id:
        initial?.id ??
        `rest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      category,
      signatureMenus: signatureMenus.length > 0 ? signatureMenus : ['대표 메뉴'],
      tags,
      distanceNote: distanceNote.trim() || '우리집 부근',
      priceRange,
      weight,
      memo: memo.trim() || undefined,
      favorite,
      lat,
      lng,
      address: address.trim() || undefined,
      kakaoPlaceId: kakaoPlaceId || undefined,
      createdAt: initial?.createdAt ?? getTodayISO(),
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
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-50">
            {initial ? '맛집 정보 수정' : '새 맛집 추가'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1 text-sm">
          {/* Kakao Place Search */}
          <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-500/25 dark:bg-amber-500/8">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <MapPin className="h-3.5 w-3.5" />
              카카오맵 장소 검색으로 위치 연결
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handlePlaceSearch();
                  }
                }}
                placeholder="예: 동네명 + 더포, 조조칼국수"
                className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              />
              <button
                type="button"
                onClick={() => void handlePlaceSearch()}
                disabled={placeSearching}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                <Search className="h-3.5 w-3.5" />
                {placeSearching ? '검색중…' : '검색'}
              </button>
            </div>
            {placeError && (
              <p className="mt-1.5 text-[0.6875rem] text-rose-600 dark:text-rose-400">
                {placeError}
              </p>
            )}
            {placeResults.length > 0 && (
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-950">
                {placeResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPlace(p)}
                    className="block w-full rounded-md px-2.5 py-1.5 text-left transition hover:bg-amber-50 dark:hover:bg-amber-400/15"
                  >
                    <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      {p.place_name}
                    </div>
                    <div className="truncate text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
                      {p.road_address_name || p.address_name}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {address && (
              <div className="mt-2 flex items-center justify-between gap-2 text-[0.6875rem] text-emerald-700 dark:text-emerald-300">
                <span className="truncate">연결됨: {address}</span>
                <button
                  type="button"
                  onClick={() => {
                    setLat(undefined);
                    setLng(undefined);
                    setAddress('');
                    setKakaoPlaceId('');
                  }}
                  className="shrink-0 underline opacity-80 hover:opacity-100"
                >
                  해제
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                식당 이름 *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 조조칼국수"
                className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                카테고리
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              >
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              추천 메뉴 (쉼표로 구분)
            </span>
            <input
              type="text"
              value={menusText}
              onChange={(e) => setMenusText(e.target.value)}
              placeholder="예: 동죽칼국수, 낙지해물파전, 물총조개탕"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              분위기/상황 태그 (쉼표로 구분)
            </span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="예: 따뜻한 국물, 가족 외식, 비 오는 날"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                거리/위치 메모
              </span>
              <input
                type="text"
                value={distanceNote}
                onChange={(e) => setDistanceNote(e.target.value)}
                placeholder="예: 도보 5분, 우리집 부근"
                className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              />
            </label>

            <div>
              <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                가격대
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {PRICE_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriceRange(p)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      priceRange === p
                        ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                        : 'border-neutral-300 bg-neutral-50 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-medium text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-200">
            <input
              type="checkbox"
              checked={favorite}
              onChange={(e) => setFavorite(e.target.checked)}
              className="accent-amber-400"
            />
            즐겨찾는 맛집으로 표시
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
              메모
            </span>
            <textarea
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="주차, 브레이크타임, 추천 팁 등"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-amber-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
            />
          </label>

          <div className="flex items-center justify-between gap-2 pt-2">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`"${initial.name}" 식당과 관련 기록을 삭제할까요?`)) {
                    onDelete(initial.id);
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                삭제
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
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
                {initial ? '수정 저장' : '맛집 추가'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
