/// <reference types="vite/client" />

interface IicChromeStorage {
  get(keys: string, callback: (items: Record<string, unknown>) => void): void
  set(items: Record<string, unknown>, callback?: () => void): void
}

interface IicChrome {
  storage?: { local: IicChromeStorage }
  runtime?: { lastError?: { message: string } }
}

declare const chrome: IicChrome | undefined
