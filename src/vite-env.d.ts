/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KAKAO_MAP_APPKEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
