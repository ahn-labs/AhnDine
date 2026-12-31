import {
  AlertCircle,
  ExternalLink,
  LocateFixed,
  MapPin,
  Maximize2,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_STYLE } from '../data/seedRestaurants';
import { useBackClose } from '../hooks/useBackClose';
import type { Restaurant, RestaurantInsight } from '../types/dine';
import {
  getKakaoAppKey,
  getKakaoMapPlaceUrl,
  loadKakaoMapsSdk,
  searchKakaoPlaces,
  type KakaoCustomOverlay,
  type KakaoMap,
  type KakaoMapsNamespace,
} from '../utils/kakaoMaps';
import { formatRelativeVisit } from '../utils/recommend';

interface MapViewProps {
  insights: RestaurantInsight[];
  theme: 'dark' | 'light';
  onLogVisit: (restaurantId: string, presetMenu?: string) => void;
  onEditRestaurant: (restaurantId: string) => void;
  onUpdateRestaurant: (restaurant: Restaurant) => void;
}

// 기본 중심 (서울 시청 기준; 좌표가 지정된 식당이 있으면 자동으로 해당 범위로 이동)
const DEFAULT_CENTER = { lat: 37.5665, lng: 126.978 };

function createMarkerElement(
  insight: RestaurantInsight,
  isSelected: boolean,
  onClick: () => void
): HTMLButtonElement {
  const { restaurant } = insight;
  const color = CATEGORY_STYLE[restaurant.category]?.wheel ?? '#d4a63c';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = restaurant.name;
  btn.style.cssText = `
    display:inline-flex;
    align-items:center;
    gap:5px;
    padding:${isSelected ? '5px 10px' : '4px 8px'};
    border-radius:9999px;
    border:${isSelected ? '2px solid #e5c158' : '1.5px solid rgba(255,255,255,0.92)'};
    background:${isSelected ? '#14161d' : 'rgba(20,22,29,0.92)'};
    color:#f7f5f0;
    font-size:${isSelected ? '12px' : '11px'};
    font-weight:700;
    box-shadow:${
      isSelected
        ? `0 0 12px rgba(229,193,88,0.65), 0 4px 12px rgba(0,0,0,0.45)`
        : '0 3px 10px rgba(0,0,0,0.38)'
    };
    cursor:pointer;
    white-space:nowrap;
    transition:transform 0.15s ease;
    transform:${isSelected ? 'scale(1.06)' : 'scale(1)'};
  `;

  const dot = document.createElement('span');
  dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:9999px;background:${color};flex-shrink:0;`;
  btn.appendChild(dot);

  const label = document.createElement('span');
  label.textContent = restaurant.name;
  btn.appendChild(label);

  btn.onclick = (e) => {
    e.stopPropagation();
    onClick();
  };
  return btn;
}

function createPopupElement(
  insight: RestaurantInsight,
  theme: 'dark' | 'light',
  onLogVisit: () => void,
  onEdit: () => void,
  onClose: () => void
): HTMLDivElement {
  const { restaurant, daysSinceLastVisit, reasonLabel } = insight;
  const isDark = theme === 'dark';
  const color = CATEGORY_STYLE[restaurant.category]?.wheel ?? '#d4a63c';

  const card = document.createElement('div');
  card.style.cssText = `
    min-width:230px;
    max-width:270px;
    padding:12px 14px;
    border-radius:14px;
    border:1px solid ${isDark ? '#242734' : '#e7e2d8'};
    background:${isDark ? '#14161d' : '#ffffff'};
    color:${isDark ? '#ede9e0' : '#1c1917'};
    box-shadow:0 12px 32px rgba(0,0,0,${isDark ? '0.58' : '0.2'});
    font-family:inherit;
    white-space:normal;
  `;

  const topRow = document.createElement('div');
  topRow.style.cssText =
    'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;';

  const catWrap = document.createElement('div');
  catWrap.style.cssText = 'display:flex;align-items:center;gap:5px;';
  const dot = document.createElement('span');
  dot.style.cssText = `width:8px;height:8px;border-radius:9999px;background:${color};flex-shrink:0;`;
  const cat = document.createElement('span');
  cat.textContent = restaurant.category;
  cat.style.cssText = 'font-size:11px;font-weight:600;opacity:0.8;';
  catWrap.append(dot, cat);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.style.cssText = `border:0;background:transparent;color:${
    isDark ? '#8e8a82' : '#6b6459'
  };cursor:pointer;font-size:12px;padding:0 2px;`;
  closeBtn.onclick = (e) => {
    e.stopPropagation();
    onClose();
  };
  topRow.append(catWrap, closeBtn);
  card.appendChild(topRow);

  const title = document.createElement('div');
  title.textContent = restaurant.name;
  title.style.cssText = 'font-size:15px;font-weight:800;margin-bottom:3px;';
  card.appendChild(title);

  const sub = document.createElement('div');
  sub.textContent = `${reasonLabel} · ${formatRelativeVisit(daysSinceLastVisit)}`;
  sub.style.cssText = `font-size:11px;color:${
    isDark ? '#8e8a82' : '#6b6459'
  };margin-bottom:6px;`;
  card.appendChild(sub);

  if (restaurant.address) {
    const addr = document.createElement('div');
    addr.textContent = restaurant.address;
    addr.style.cssText = `font-size:11px;color:${
      isDark ? '#b8b2a6' : '#4d473e'
    };margin-bottom:8px;`;
    card.appendChild(addr);
  }

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:8px;';

  const logBtn = document.createElement('button');
  logBtn.type = 'button';
  logBtn.textContent = '식사 기록';
  logBtn.style.cssText =
    'flex:1;padding:6px 8px;border-radius:8px;border:0;background:#e5c158;color:#0b0c10;font-size:11px;font-weight:800;cursor:pointer;';
  logBtn.onclick = (e) => {
    e.stopPropagation();
    onLogVisit();
  };

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.textContent = '편집';
  editBtn.style.cssText = `padding:6px 8px;border-radius:8px;border:1px solid ${
    isDark ? '#343746' : '#d5cec0'
  };background:transparent;color:${
    isDark ? '#dcd6ca' : '#35302a'
  };font-size:11px;font-weight:600;cursor:pointer;`;
  editBtn.onclick = (e) => {
    e.stopPropagation();
    onEdit();
  };

  const linkBtn = document.createElement('a');
  linkBtn.href = getKakaoMapPlaceUrl(
    restaurant.name,
    restaurant.lat,
    restaurant.lng,
    restaurant.kakaoPlaceId
  );
  linkBtn.target = '_blank';
  linkBtn.rel = 'noopener noreferrer';
  linkBtn.textContent = '카카오맵';
  linkBtn.style.cssText = `padding:6px 8px;border-radius:8px;border:1px solid ${
    isDark ? '#343746' : '#d5cec0'
  };background:transparent;color:${
    isDark ? '#e5c158' : '#b45309'
  };font-size:11px;font-weight:600;text-decoration:none;`;

  actions.append(logBtn, editBtn, linkBtn);
  card.appendChild(actions);

  return card;
}

export function MapView({
  insights,
  theme,
  onLogVisit,
  onEditRestaurant,
  onUpdateRestaurant,
}: MapViewProps) {
  const appKey = getKakaoAppKey();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<KakaoMap | null>(null);
  const mapsRef = useRef<KakaoMapsNamespace | null>(null);
  const markerOverlaysRef = useRef<KakaoCustomOverlay[]>([]);
  const popupOverlayRef = useRef<KakaoCustomOverlay | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'nokey'>(
    appKey ? 'loading' : 'nokey'
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [autoAssigning, setAutoAssigning] = useState(false);
  const [autoMessage, setAutoMessage] = useState<string | null>(null);

  useBackClose(selectedId !== null, () => setSelectedId(null));

  const mappedInsights = useMemo(
    () =>
      insights.filter(
        (i) =>
          typeof i.restaurant.lat === 'number' &&
          typeof i.restaurant.lng === 'number'
      ),
    [insights]
  );

  const unmappedInsights = useMemo(
    () =>
      insights.filter(
        (i) =>
          typeof i.restaurant.lat !== 'number' ||
          typeof i.restaurant.lng !== 'number'
      ),
    [insights]
  );

  const fitAllBounds = useCallback(() => {
    const maps = mapsRef.current;
    const map = mapRef.current;
    if (!maps || !map) return;

    if (mappedInsights.length === 0) {
      map.setCenter(new maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng));
      map.setLevel(6);
      return;
    }

    if (mappedInsights.length === 1) {
      const r = mappedInsights[0].restaurant;
      map.setCenter(new maps.LatLng(r.lat!, r.lng!));
      map.setLevel(4);
      return;
    }

    const bounds = new maps.LatLngBounds();
    for (const item of mappedInsights) {
      bounds.extend(new maps.LatLng(item.restaurant.lat!, item.restaurant.lng!));
    }
    if (!bounds.isEmpty()) {
      map.setBounds(bounds, 64, 48, 64, 48);
    }
  }, [mappedInsights]);

  // Initialize Kakao Map once
  useEffect(() => {
    if (!appKey) {
      setStatus('nokey');
      return;
    }
    let cancelled = false;
    setStatus('loading');

    loadKakaoMapsSdk(appKey)
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        mapsRef.current = maps;
        const map = new maps.Map(containerRef.current, {
          center: new maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
          level: 5,
        });
        map.addControl(new maps.ZoomControl(), maps.ControlPosition.TOPRIGHT);
        mapRef.current = map;
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      markerOverlaysRef.current.forEach((ov) => ov.setMap(null));
      markerOverlaysRef.current = [];
      popupOverlayRef.current?.setMap(null);
      popupOverlayRef.current = null;
      mapRef.current = null;
    };
  }, [appKey]);

  // Fit bounds when ready or when mapped list changes
  useEffect(() => {
    if (status !== 'ready') return;
    fitAllBounds();
  }, [status, fitAllBounds]);

  // Render marker overlays
  useEffect(() => {
    if (status !== 'ready') return;
    const maps = mapsRef.current;
    const map = mapRef.current;
    if (!maps || !map) return;

    markerOverlaysRef.current.forEach((ov) => ov.setMap(null));
    markerOverlaysRef.current = mappedInsights.map((insight) => {
      const pos = new maps.LatLng(insight.restaurant.lat!, insight.restaurant.lng!);
      const isSelected = insight.restaurant.id === selectedId;
      const overlay = new maps.CustomOverlay({
        position: pos,
        content: createMarkerElement(insight, isSelected, () => {
          setSelectedId(insight.restaurant.id);
          map.panTo(pos);
        }),
        yAnchor: 1,
        zIndex: isSelected ? 20 : 10,
        clickable: true,
      });
      overlay.setMap(map);
      return overlay;
    });
  }, [status, mappedInsights, selectedId]);

  // Render popup overlay for selected restaurant
  useEffect(() => {
    if (status !== 'ready') return;
    const maps = mapsRef.current;
    const map = mapRef.current;
    if (!maps || !map) return;

    popupOverlayRef.current?.setMap(null);
    popupOverlayRef.current = null;

    if (!selectedId) return;
    const target = mappedInsights.find((i) => i.restaurant.id === selectedId);
    if (!target) return;

    const pos = new maps.LatLng(target.restaurant.lat!, target.restaurant.lng!);
    const overlay = new maps.CustomOverlay({
      position: pos,
      content: createPopupElement(
        target,
        theme,
        () => onLogVisit(target.restaurant.id),
        () => onEditRestaurant(target.restaurant.id),
        () => setSelectedId(null)
      ),
      yAnchor: 1.24,
      zIndex: 30,
      clickable: true,
    });
    overlay.setMap(map);
    popupOverlayRef.current = overlay;
  }, [status, selectedId, mappedInsights, theme, onLogVisit, onEditRestaurant]);

  const handleFocusRestaurant = (insight: RestaurantInsight) => {
    if (
      typeof insight.restaurant.lat !== 'number' ||
      typeof insight.restaurant.lng !== 'number'
    ) {
      onEditRestaurant(insight.restaurant.id);
      return;
    }
    const maps = mapsRef.current;
    const map = mapRef.current;
    setSelectedId(insight.restaurant.id);
    if (maps && map) {
      map.panTo(new maps.LatLng(insight.restaurant.lat, insight.restaurant.lng));
      if (map.getLevel() > 5) map.setLevel(4, { animate: true });
    }
  };

  const handleLocateMe = () => {
    const maps = mapsRef.current;
    const map = mapRef.current;
    if (!maps || !map || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      map.panTo(new maps.LatLng(pos.coords.latitude, pos.coords.longitude));
      map.setLevel(4, { animate: true });
    });
  };

  const handleAutoAssignNearby = async () => {
    if (!appKey || autoAssigning) return;
    const targets = unmappedInsights.length > 0 ? unmappedInsights : insights;
    if (targets.length === 0) return;

    if (!navigator.geolocation) {
      setAutoMessage('브라우저에서 위치 정보를 지원하지 않습니다.');
      return;
    }

    setAutoAssigning(true);
    setAutoMessage('현재 위치를 확인하는 중…');

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });

      const myLat = position.coords.latitude;
      const myLng = position.coords.longitude;
      let matchedCount = 0;
      const missed: string[] = [];

      for (let i = 0; i < targets.length; i += 1) {
        const rest = targets[i].restaurant;
        setAutoMessage(
          `주변 검색 중 (${i + 1}/${targets.length}): ${rest.name}`
        );

        let results = await searchKakaoPlaces(appKey, rest.name, {
          lat: myLat,
          lng: myLng,
          radius: 5000,
          sort: 'distance',
          size: 5,
        });

        if (results.length === 0) {
          results = await searchKakaoPlaces(appKey, rest.name, {
            lat: myLat,
            lng: myLng,
            radius: 15000,
            sort: 'distance',
            size: 5,
          });
        }

        if (results.length > 0) {
          const best = results[0];
          onUpdateRestaurant({
            ...rest,
            lat: Number(best.y),
            lng: Number(best.x),
            address: best.road_address_name || best.address_name,
            kakaoPlaceId: best.id,
          });
          matchedCount += 1;
        } else {
          missed.push(rest.name);
        }
      }

      if (missed.length > 0) {
        setAutoMessage(
          `${matchedCount}곳 자동 지정 완료 · 미발견 ${missed.length}곳 (${missed.join(', ')})`
        );
      } else {
        setAutoMessage(`${matchedCount}곳 모두 내 위치 주변으로 지정했습니다!`);
      }
    } catch {
      setAutoMessage(
        '위치 권한을 허용해 주세요. 브라우저 주소창 왼쪽 아이콘에서 위치를 허용한 뒤 다시 시도해 주세요.'
      );
    } finally {
      setAutoAssigning(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-900/70">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
            우리집 주변 맛집 지도 (카카오맵)
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            &ldquo;내 위치 주변 자동 지정&rdquo;을 누르면 현재 위치 기준으로 가장 가까운 지점을 한 번에 연결합니다.
          </p>
          {autoMessage && (
            <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              {autoMessage}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleAutoAssignNearby()}
            disabled={status !== 'ready' || autoAssigning}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
          >
            {autoAssigning ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {unmappedInsights.length > 0
              ? `내 위치 주변 자동 지정 (${unmappedInsights.length}곳)`
              : '내 위치 기준으로 재지정'}
          </button>
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={status !== 'ready'}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-100 px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            내 위치
          </button>
          <button
            type="button"
            onClick={fitAllBounds}
            disabled={status !== 'ready'}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-400/15 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-400/25 disabled:opacity-50 dark:border-amber-400/40 dark:text-amber-200"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            전체 보기
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Map Canvas */}
        <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 lg:col-span-8 dark:border-neutral-800 dark:bg-neutral-900">
          <div ref={containerRef} className="h-[460px] w-full sm:h-[520px]" />

          {status !== 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/85 p-6 text-center text-neutral-200">
              <AlertCircle className="mb-2 h-8 w-8 text-amber-400" />
              {status === 'loading' && (
                <p className="text-sm font-medium">카카오맵을 불러오는 중…</p>
              )}
              {status === 'nokey' && (
                <>
                  <p className="text-sm font-bold">
                    VITE_KAKAO_MAP_APPKEY 환경 변수가 없습니다.
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    프로젝트 루트 <code>.env</code> 파일에 JavaScript 앱 키를 설정해 주세요.
                  </p>
                </>
              )}
              {status === 'error' && (
                <>
                  <p className="text-sm font-bold">카카오맵 SDK를 불러오지 못했습니다.</p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-400">
                    카카오 개발자 콘솔 &gt; 플랫폼 &gt; Web 도메인에 현재 접속 주소
                    (예: <code>http://localhost:5173</code>)가 등록되어 있는지 확인해 주세요.
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Sidebar list */}
        <div className="flex max-h-[520px] flex-col gap-3 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-3.5 lg:col-span-4 dark:border-neutral-800 dark:bg-neutral-900/80">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
                지도 표시됨 ({mappedInsights.length}곳)
              </h3>
            </div>
            {mappedInsights.length === 0 ? (
              <p className="rounded-lg border border-dashed border-neutral-300 px-3 py-4 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                아직 위치가 연결된 맛집이 없습니다.
                <br />
                아래 식당의 &ldquo;위치 지정&rdquo; 버튼을 눌러 검색해 보세요.
              </p>
            ) : (
              <div className="space-y-1.5">
                {mappedInsights.map((item) => {
                  const active = item.restaurant.id === selectedId;
                  const catStyle = CATEGORY_STYLE[item.restaurant.category];
                  return (
                    <button
                      key={item.restaurant.id}
                      type="button"
                      onClick={() => handleFocusRestaurant(item)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition ${
                        active
                          ? 'border-amber-400 bg-amber-50 dark:border-amber-400/70 dark:bg-amber-400/12'
                          : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950/60 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${catStyle.dot}`} />
                          <span className="truncate text-xs font-bold text-neutral-900 dark:text-neutral-100">
                            {item.restaurant.name}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
                          {item.restaurant.address || item.restaurant.distanceNote}
                        </p>
                      </div>
                      <span className="shrink-0 text-[0.6875rem] text-neutral-400">
                        {item.restaurant.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {unmappedInsights.length > 0 && (
            <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
              <h3 className="mb-2 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                위치 미지정 ({unmappedInsights.length}곳)
              </h3>
              <div className="space-y-1.5">
                {unmappedInsights.map((item) => (
                  <div
                    key={item.restaurant.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-950/50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span className="truncate text-xs font-semibold text-neutral-800 dark:text-neutral-100">
                          {item.restaurant.name}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={getKakaoMapPlaceUrl(item.restaurant.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md border border-neutral-200 p-1 text-neutral-500 hover:bg-neutral-200 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800"
                        title="카카오맵에서 보기"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onEditRestaurant(item.restaurant.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-400/15 px-2 py-1 text-[0.6875rem] font-semibold text-amber-800 hover:bg-amber-400/25 dark:border-amber-400/40 dark:text-amber-200"
                      >
                        <Search className="h-3 w-3" />
                        위치 지정
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick legend / action tip */}
          <div className="mt-auto rounded-lg border border-neutral-200/70 bg-neutral-50 p-2.5 text-[0.6875rem] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/50 dark:text-neutral-400">
            <div className="flex items-center gap-1.5 font-semibold text-neutral-700 dark:text-neutral-300">
              <UtensilsCrossed className="h-3 w-3 text-amber-500" />
              팁
            </div>
            <p className="mt-0.5 leading-relaxed">
              마커를 클릭하면 추천 이유와 마지막 방문일을 확인하고 바로 식사 기록을 남길 수 있습니다.
            </p>
            <div className="mt-1 flex items-center gap-1 text-neutral-400">
              <Pencil className="h-3 w-3" />
              &ldquo;편집&rdquo;에서 카카오 장소 검색으로 정확한 지점을 언제든 변경할 수 있어요.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
