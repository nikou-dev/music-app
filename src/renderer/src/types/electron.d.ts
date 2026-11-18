export {};

declare global {
  interface Window {
    electronAPI: {
      close: () => Promise<void>;
      minimize: () => Promise<void>;
      maximize: () => Promise<boolean>;
    };
  }
}
