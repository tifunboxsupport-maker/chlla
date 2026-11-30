import { Outlet } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Header from "../components/layout/Header";
import MobileBottomNav from "../components/layout/MobileBottomNav";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white pb-16 md:pb-0">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
