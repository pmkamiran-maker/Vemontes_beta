import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { LanguageProvider } from "@/i18n";
import { products } from "@/data/products";
import Favorites from "@/pages/Favorites";
import ProductCard from "@/components/ProductCard";

const session = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => session }));
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ totalItems: 4 }) }));
vi.mock("@/context/CatalogContext", () => ({
  useCatalog: () => ({ products: [products[0]], isLoading: false, error: "" }),
}));

function Content() {
  const location = useLocation();
  const navigate = useNavigate();
  return <>
    <output>{location.pathname + location.search}</output>
    <button onClick={() => navigate(-1)}>Back</button>
    <ProductCard product={products[0]} />
  </>;
}
function page(path = "/") {
  return render(<LanguageProvider>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/favorites" element={<Favorites />} />
          <Route path="*" element={<Content />} />
        </Route>
      </Routes>
    </MemoryRouter>
  </LanguageProvider>);
}
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const current = () => find(".vm-dock [aria-current=page]");
const open = (href: string) => fireEvent.click(find('.vm-dock a[href="' + href + '"]'));

beforeEach(() => {
  session.user = null;
  localStorage.clear();
  localStorage.setItem("lumiere-language", "ru");
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

describe("Vemontes mobile store", () => {
  it("uses one five-item dock with the active destination always in the middle", () => {
    page();
    expect(current()).toHaveTextContent("Главная");
    for (const path of ["/shop", "/care", "/cart", "/login", "/", "/cart"]) {
      open(path);
      const links = [...document.querySelectorAll(".vm-dock a")];
      expect(links).toHaveLength(5);
      expect(links[2]).toBe(current());
      expect(links[2]).toHaveAttribute("href", path);
      expect(find("output")).toHaveTextContent(path);
    }
    expect(find(".vm-dock-count")).toHaveTextContent("4");
    fireEvent.click(find("main button"));
    expect(current()).toHaveTextContent("Главная");
  });

  it("keeps the three header actions and searches both by Enter and by a suggestion", () => {
    page();
    const bar = find(".vm-phone-row");
    expect([...bar.children].map(node => node.tagName)).toEqual(["BUTTON", "A", "A"]);
    expect(bar.children[1]).toHaveTextContent("VEMONTES");
    expect(bar.children[2]).toHaveAttribute("href", "/favorites");
    const field = within(find(".vm-phone-head")).getByPlaceholderText("Поиск по товарам и брендам");
    fireEvent.change(field, { target: { value: "AXCNE" } });
    fireEvent.click(find(".vm-suggestions a"));
    expect(find("output")).toHaveTextContent("/product/" + products[0].slug);
    expect(current()).toHaveTextContent("Каталог");
    fireEvent.change(field, { target: { value: "a & b" } });
    fireEvent.submit(find(".vm-phone-search"));
    expect(find("output")).toHaveTextContent("/shop?q=a%20%26%20b");
    expect(document.querySelector(".vm-suggestions")).toBeNull();
    fireEvent.click(find(".vm-phone-search button:last-child"));
    expect(field).toHaveValue("");
  });

  it("retains all languages and closes the menu when navigating", () => {
    session.user = { id: "shopper" };
    page("/account");
    expect(current()).toHaveAttribute("href", "/account");
    fireEvent.click(find(".vm-phone-row button"));
    expect(find("#vm-store-menu")).toHaveClass("open");
    for (const [lang, name] of [["tm","Profil"],["en","Profile"],["ru","Профиль"]]) {
      fireEvent.change(find(".vm-phone-options select"), { target: { value: lang } });
      expect(current()).toHaveTextContent(name);
    }
    fireEvent.click(find(".vm-phone-options a"));
    expect(find("#vm-store-menu")).not.toHaveClass("open");
    expect(current()).toHaveTextContent("Каталог");
  });

  it("persists saved products on the device without mixing separate accounts", () => {
    const guest = page();
    fireEvent.click(find(".vm-like"));
    fireEvent.click(find(".vm-saved"));
    expect(find(".vm-favorites a")).toHaveAttribute("href", "/product/" + products[0].slug);
    guest.unmount();
    session.user = { id: "other" };
    const other = page("/favorites");
    expect(document.querySelector(".vm-favorites .vm-item")).toBeNull();
    other.unmount();
    session.user = null;
    page("/favorites");
    fireEvent.click(find(".vm-like"));
    expect(document.querySelector(".vm-favorites .vm-item")).toBeNull();
    expect(document.querySelector(".vm-saved i")).toBeNull();
  });

  it("leaves admin screens clear", () => {
    page("/admin");
    expect(document.querySelector(".vm-dock")).toBeNull();
  });
});
