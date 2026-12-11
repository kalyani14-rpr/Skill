/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthView, type AuthMode } from './components/AuthView';
import { BrandLogo } from './components/BrandLogo';
import { DashboardShell } from './components/DashboardShell';
import { LandingPage } from './components/LandingPage';
import { CareerExplorer } from './components/modules/CareerExplorer';
import { AuthProvider, useAuth } from './context/AuthContext';

type AppRoute = 'landing' | 'auth' | 'careers' | 'dashboard';

function AppRouter() {
  const { user } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setRoute('auth');
  };

  if (route === 'dashboard') {
    if (!user) {
      return (
        <AuthView
          initialMode="login"
          onBackHome={() => setRoute('landing')}
          onSuccess={() => setRoute('dashboard')}
        />
      );
    }
    return <DashboardShell onBackLanding={() => setRoute('landing')} />;
  }

  if (route === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        onBackHome={() => setRoute('landing')}
        onSuccess={() => setRoute('dashboard')}
      />
    );
  }

  if (route === 'careers') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
            <button type="button" onClick={() => setRoute('landing')}>
              <BrandLogo />
            </button>
            <div className="flex items-center gap-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => setRoute('dashboard')}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold whitespace-nowrap"
                >
                  Open Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold whitespace-nowrap"
                >
                  Get Started
                </button>
              )}
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-6 py-8">
          <CareerExplorer
            isAuthenticated={Boolean(user)}
            onBackHome={() => setRoute('landing')}
            onRequireAuth={() => openAuth('register')}
            onSelectForGap={() => setRoute('dashboard')}
            onSelectForRoadmap={() => setRoute('dashboard')}
          />
        </main>
      </div>
    );
  }

  return (
    <LandingPage
      onOpenAuth={openAuth}
      onExploreCareers={() => setRoute('careers')}
      onOpenDashboard={() => setRoute('dashboard')}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
