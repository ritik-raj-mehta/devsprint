import { Outlet } from 'react-router-dom';
import { BottomNav } from '@/components/navigation/BottomNav';
import { Sidebar } from '@/components/navigation/Sidebar';
import { TopBar } from '@/components/navigation/TopBar';
import { PwaPrompts } from '@/components/shared/PwaPrompts';
import { Toaster } from '@/components/shared/Toaster';

export function AppLayout() {
  return (
    <div className="min-h-screen w-full bg-bg text-text-primary flex overflow-x-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <PwaPrompts />
        <main className="flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <Toaster />
    </div>
  );
}
