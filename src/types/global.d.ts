interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperAPI {
  open(): Promise<EyeDropperResult>;
  abort(): void;
}

declare global {
  interface Window {
    EyeDropper: new () => EyeDropperAPI;
  }
}

export {};
