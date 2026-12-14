import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";

type Favorites = { slugs: string[]; toggle: (slug: string) => void };
const FavoritesContext = createContext<Favorites>({ slugs: [], toggle: () => {} });

function read(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const key = "vemontes:favorites:" + (user?.id ?? "guest");
  const [saved, setSaved] = useState(() => ({ key, slugs: read(key) }));
  const slugs = saved.key === key ? saved.slugs : read(key);

  useEffect(() => {
    setSaved(previous => previous.key === key ? previous : { key, slugs: read(key) });
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setSaved({ key, slugs: read(key) });
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  const toggle = (slug: string) => {
    const next = slugs.includes(slug) ? slugs.filter(item => item !== slug) : [slug, ...slugs];
    setSaved({ key, slugs: next });
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep the in-memory list when storage is disabled. */ }
  };

  return <FavoritesContext.Provider value={{ slugs, toggle }}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
