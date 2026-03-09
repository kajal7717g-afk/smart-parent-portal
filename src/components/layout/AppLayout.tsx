import { Outlet } from "react-router-dom";
import { MobileNav } from "./MobileNav";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-gradient-surface">
      <main className="pb-20">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
