/// <reference types="vite/client" />

// Put on the page by the gateway (ThinkgrowGame) and by tg-client.js (TgClient).
interface Window {
  ThinkgrowGame?: { role: 'teacher' | 'student'; display_name: string; actor_id: string; base_path: string; library?: import('./types').Library };
  TgClient?: {
    url(path: string): string;
    fetch(path: string, options?: RequestInit): Promise<Response>;
    me: { role: 'teacher' | 'student'; display_name: string; actor_id: string } | null;
  };
}
