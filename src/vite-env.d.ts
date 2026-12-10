/// <reference types="vite/client" />

interface Window {
  myLibrary: {
    seed(): Promise<number>;
    clear(): Promise<void>;
    reset(): Promise<number>;
    stress(total?: number): Promise<number>;
  };
}
