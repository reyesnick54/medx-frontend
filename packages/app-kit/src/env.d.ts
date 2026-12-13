/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_MEDX_DEMO?: string;
}
declare module '*.png' {
  const src: string;
  export default src;
}
