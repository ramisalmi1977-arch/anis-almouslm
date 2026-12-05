/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { HomeDashboard } from './components/home/HomeDashboard';
import { KhatmahView } from './components/views/KhatmahView';
import { AdhkarView } from './components/views/AdhkarView';
import { DuasView } from './components/views/DuasView';
import { MushafView } from './components/views/MushafView';
import { TafsirView } from './components/views/TafsirView';
import { HadithView } from './components/views/HadithView';
import { PrayerQiblaView } from './components/views/PrayerQiblaView';
import { SettingsView } from './components/views/SettingsView';

function ActiveViewRouter() {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'home':
      return <HomeDashboard />;
    case 'mushaf':
      return <MushafView />;
    case 'tafsir':
      return <TafsirView />;
    case 'khatmah':
      return <KhatmahView />;
    case 'adhkar':
      return <AdhkarView />;
    case 'duas':
      return <DuasView />;
    case 'hadith':
      return <HadithView />;
    case 'prayer':
      return <PrayerQiblaView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <HomeDashboard />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveViewRouter />
      </AppShell>
    </AppProvider>
  );
}
