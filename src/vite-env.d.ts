/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface Window {
  myLibrary: {
    seed(): Promise<number>;
    clear(): Promise<void>;
    reset(): Promise<number>;
    stress(total?: number): Promise<number>;
  };
}
