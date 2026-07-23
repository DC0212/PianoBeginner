/// <reference types="vite/client" />

interface Window {
  desktop?: {
    setMiniMode: (enabled: boolean) => void
  }
}
