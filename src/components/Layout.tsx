import { Outlet } from "react-router-dom";
import { Suspense } from "react";
import Header from "./Header";
import Footer from "./Footer";
import ScrollToTop from "./ScrollToTop";
import MobileNavigation from "./MobileNavigation";
import { FavoritesProvider } from "@/context/FavoritesContext";

export default function Layout() {
  return (
    <FavoritesProvider>
      <div className="vm-store min-h-screen bg-background">
        <Header />
        <main className="min-h-[70vh] pt-[76px]">
          <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
            <ScrollToTop />
            <Outlet />
          </Suspense>
        </main>
        <Footer />
        <MobileNavigation />
      </div>
    </FavoritesProvider>
  );
}
