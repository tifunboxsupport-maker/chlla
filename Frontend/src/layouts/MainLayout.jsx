import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "../components/common/StateViews";
import Footer from "../components/layout/Footer";
import Header from "../components/layout/Header";
import MobileBottomNav from "../components/layout/MobileBottomNav";

export default function MainLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const hideBottomNav =
    pathname.startsWith("/tours/") ||
    pathname.startsWith("/vehicles/") ||
    ["/login", "/register", "/forgot-password", "/reset-password"].includes(pathname);

  return (
    <div
      className={`flex min-h-screen flex-col bg-white ${
        hideBottomNav ? "" : "pb-16 md:pb-0"
      }`}
    >
      <Header />
      <main className="flex-1">
        <Suspense fallback={<LoadingState />}>
          <div key={pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
