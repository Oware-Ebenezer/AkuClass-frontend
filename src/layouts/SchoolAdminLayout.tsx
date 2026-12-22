import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';

/** The frame of every screen behind sign-in: /app for admins and teachers, /platform for a Super Admin. */
export default function SchoolAdminLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-warm-100 print:bg-white">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="lg:pl-64 print:pl-0">
        <Header onMenu={() => setNavOpen(true)} />
        <main className="pt-16 print:pt-0">
          {/* Keyed by path, so moving to another screen clears a crash. */}
          <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
