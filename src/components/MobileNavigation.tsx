import { useLayoutEffect, useRef } from "react";
import { Home, LayoutGrid, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/i18n";
import "./MobileNavigation.css";

const labels = {
  ru: ["Главная", "Каталог", "Подбор", "Корзина", "Профиль"],
  en: ["Home", "Shop", "Skin care", "Cart", "Profile"],
  tm: ["Baş sahypa", "Katalog", "Saýlaw", "Sebet", "Profil"],
};
const icons = [Home, LayoutGrid, Sparkles, ShoppingBag, UserRound];
const slots = [-2, -1, 0, 1, 2];

function selectedTab(path: string, hash: string) {
  if (path === "/care" || (path === "/shop" && hash === "#beauty-recommender")) return 2;
  if (/^\/(shop|product|collections|promotion|favorites)(\/|$)/.test(path)) return 1;
  if (path === "/cart" || path === "/checkout") return 3;
  if (/^\/(account|login|register|orders|forgot-password|reset-password)$/.test(path)) return 4;
  return 0;
}

export default function MobileNavigation() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const active = selectedTab(path, location.hash);
  const previous = useRef(active);
  const tray = useRef<HTMLDivElement>(null);
  const destinations = ["/", "/shop", "/care", "/cart", user ? "/account" : "/login"];

  // Render in visual order for keyboard navigation. Wrap the outer items at
  // the edge of the tray instead of sliding them across the other buttons.
  useLayoutEffect(() => {
    const shift = (active - previous.current + 7) % 5 - 2;
    previous.current = active;
    const rail = tray.current;
    if (!shift || !rail || !rail.offsetWidth || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations = Array.from(rail.children).map(item => item.animate?.(
      [{ transform: "translateX(" + shift * 100 + "%)" }, { transform: "translateX(0)" }],
      { duration: 320, easing: "cubic-bezier(.22,.8,.25,1)" },
    ));
    return () => animations.forEach(animation => animation?.cancel());
  }, [active]);

  if (path === "/admin" || path === "/auth/callback") return null;

  return <nav className="vm-dock" aria-label={{ru:"Основные разделы",en:"Main navigation",tm:"Esasy bölümler"}[language]}>
    <div className="vm-dock-track" ref={tray}>
      {slots.map(slot => {
        const id = (active + slot + 5) % 5;
        const Icon = icons[id];
        const to = destinations[id];
        return <Link key={id} to={to} className="vm-dock-link" data-slot={slot}
          aria-current={slot === 0 ? "page" : undefined}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            if (path === to && !location.search && !location.hash) {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "auto" });
            }
          }}>
          <span className="vm-dock-icon">
            <Icon size={21} strokeWidth={1.65} aria-hidden="true" />
            {id === 3 && totalItems > 0 && <span className="vm-dock-count">{totalItems > 99 ? "99+" : totalItems}</span>}
          </span>
          <span className="vm-dock-label">{labels[language][id]}</span>
        </Link>;
      })}
    </div>
  </nav>;
}
