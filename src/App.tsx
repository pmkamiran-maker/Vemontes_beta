import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Layout from "@/components/Layout";
import Index from "./pages/Index";
import ProductDetail from "./pages/ProductDetail";
import { LanguageProvider } from "@/i18n";
import { CatalogProvider } from "@/context/CatalogContext";

const Shop = lazy(() => import("./pages/Shop"));
const Favorites = lazy(() => import("./pages/Favorites"));
const BeautyRecommender = lazy(() => import("./components/BeautyRecommender"));
const StoreBoard = lazy(() => import("./pages/StoreBoard"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const Cart = lazy(() => import("./pages/Cart"));
const CoreCollection = lazy(() => import("./pages/CoreCollection"));
const SetsAndPairs = lazy(() => import("./pages/SetsAndPairs"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Account = lazy(() => import("./pages/Account"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <CatalogProvider>
        <TooltipProvider>
          <AuthProvider>
            <CartProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<Index />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/favorites" element={<Favorites />} />
                  <Route path="/care" element={<div className="catalog-advisor"><BeautyRecommender /></div>} />
                  <Route path="/promotion" element={<StoreBoard page="promotion" />} />
                  <Route path="/reviews" element={<StoreBoard page="reviews" />} />
                  <Route path="/events" element={<StoreBoard page="events" />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/product/:slug" element={<ProductDetail />} />
                  <Route path="/collections/core" element={<CoreCollection />} />
                  <Route path="/collections/sets-and-pairs" element={<SetsAndPairs />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/admin" element={<Admin />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </BrowserRouter>
            </CartProvider>
          </AuthProvider>
        </TooltipProvider>
      </CatalogProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
