export interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}

export interface KakaoLatLngBounds {
  extend(latlng: KakaoLatLng): void;
  isEmpty(): boolean;
}

export interface KakaoMap {
  setCenter(latlng: KakaoLatLng): void;
  panTo(latlng: KakaoLatLng): void;
  setLevel(level: number, options?: { animate?: boolean }): void;
  getLevel(): number;
  setBounds(
    bounds: KakaoLatLngBounds,
    paddingTop?: number,
    paddingRight?: number,
    paddingBottom?: number,
    paddingLeft?: number
  ): void;
  relayout(): void;
  addControl(control: unknown, position: unknown): void;
}

export interface KakaoCustomOverlay {
  setMap(map: KakaoMap | null): void;
  setPosition(latlng: KakaoLatLng): void;
  setZIndex(zIndex: number): void;
  setContent(content: HTMLElement | string): void;
}

export interface KakaoPlaceResult {
  id: string;
  place_name: string;
  category_name: string;
  address_name: string;
  road_address_name: string;
  phone: string;
  x: string; // lng
  y: string; // lat
  place_url: string;
}

export interface KakaoPlacesService {
  keywordSearch(
    keyword: string,
    callback: (data: KakaoPlaceResult[], status: string) => void,
    options?: {
      location?: KakaoLatLng;
      radius?: number;
      size?: number;
      sort?: 'distance' | 'accuracy';
      category_group_code?: string;
    }
  ): void;
}

export interface KakaoMapsNamespace {
  load(callback: () => void): void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoLatLngBounds;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number }
  ) => KakaoMap;
  ZoomControl: new () => unknown;
  ControlPosition: { TOPLEFT: unknown; TOPRIGHT: unknown };
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: HTMLElement | string;
    xAnchor?: number;
    yAnchor?: number;
    zIndex?: number;
    clickable?: boolean;
  }) => KakaoCustomOverlay;
  services: {
    Places: new () => KakaoPlacesService;
    Status: {
      OK: string;
      ZERO_RESULT: string;
      ERROR: string;
    };
  };
}

declare global {
  interface Window {
    kakao?: { maps?: KakaoMapsNamespace };
  }
}

let loadPromise: Promise<KakaoMapsNamespace> | null = null;

export function getKakaoAppKey(): string {
  return import.meta.env.VITE_KAKAO_MAP_APPKEY?.trim() || '';
}

export function loadKakaoMapsSdk(appKey: string): Promise<KakaoMapsNamespace> {
  if (window.kakao?.maps?.services) {
    return new Promise((resolve) => {
      window.kakao!.maps!.load(() => resolve(window.kakao!.maps!));
    });
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(
      appKey
    )}&libraries=services&autoload=false`;
    script.async = true;
    script.onload = () => {
      if (!window.kakao?.maps) {
        loadPromise = null;
        reject(new Error('Kakao Maps SDK loaded without kakao.maps'));
        return;
      }
      window.kakao.maps.load(() => resolve(window.kakao!.maps!));
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load Kakao Maps SDK'));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

export interface PlaceSearchOptions {
  lat?: number;
  lng?: number;
  radius?: number;
  sort?: 'distance' | 'accuracy';
  size?: number;
}

export function searchKakaoPlaces(
  appKey: string,
  keyword: string,
  options?: PlaceSearchOptions
): Promise<KakaoPlaceResult[]> {
  const q = keyword.trim();
  if (!q) return Promise.resolve([]);
  return loadKakaoMapsSdk(appKey).then(
    (maps) =>
      new Promise((resolve, reject) => {
        const places = new maps.services.Places();
        const opts: {
          location?: KakaoLatLng;
          radius?: number;
          size?: number;
          sort?: 'distance' | 'accuracy';
        } = {
          size: options?.size ?? 8,
        };
        if (typeof options?.lat === 'number' && typeof options?.lng === 'number') {
          opts.location = new maps.LatLng(options.lat, options.lng);
          opts.radius = options.radius ?? 5000;
          opts.sort = options.sort ?? 'distance';
        }
        places.keywordSearch(
          q,
          (data, status) => {
            if (status === maps.services.Status.OK) {
              resolve(data);
            } else if (status === maps.services.Status.ZERO_RESULT) {
              resolve([]);
            } else {
              reject(new Error('카카오 장소 검색 중 오류가 발생했습니다.'));
            }
          },
          opts
        );
      })
  );
}

export function getKakaoMapPlaceUrl(
  name: string,
  lat?: number,
  lng?: number,
  placeId?: string
): string {
  if (placeId) return `https://place.map.kakao.com/${encodeURIComponent(placeId)}`;
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lng}`;
  }
  return `https://map.kakao.com/link/search/${encodeURIComponent(name)}`;
}
