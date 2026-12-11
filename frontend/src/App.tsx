import { Routes, Route } from "react-router-dom";
import { CartProvider } from "./components/cart-context";
import { NotificationProvider } from "./components/ui/notification-modal";
import Layout from "./components/Layout";
import { ScrollToTop } from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";
import CategoriesPage from "./pages/CategoriesPage";
import CartPage from "./pages/CartPage";
import { lazy, Suspense } from "react";
const AdminPage = lazy(() => import("./pages/AdminPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));

function App() {
  return (
    <NotificationProvider>
      <CartProvider>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route
              path="/product/:id"
              element={
                <Suspense fallback={<p>Загрузка…</p>}>
                  <ProductPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<p>Загрузка…</p>}>
                  <AdminPage />
                </Suspense>
              }
            />
          </Routes>
        </Layout>
      </CartProvider>
    </NotificationProvider>
  );
}

export default App;
