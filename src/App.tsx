/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider } from './context/FirebaseContext';
import { Header } from './components/Header';
import { RiverRaidBanner } from './components/RiverRaidBanner';
import { HeroSection } from './components/HeroSection';
import { ImportantNoticesSection } from './components/ImportantNoticesSection';
import { AboutSection } from './components/AboutSection';
import { SolarAnimationStudio } from './components/SolarAnimationStudio';
import { InstallationsSection } from './components/InstallationsSection';
import { QuoteSection } from './components/QuoteSection';
import { FaqSection } from './components/FaqSection';
import { StoreLocationSection } from './components/StoreLocationSection';
import { Footer } from './components/Footer';
import { AdminDrawer } from './components/AdminDrawer';

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
          <Header />
          <RiverRaidBanner />
          <main className="flex-1">
            <HeroSection />
            <ImportantNoticesSection />
            <AboutSection />
            <SolarAnimationStudio />
            <InstallationsSection />
            <QuoteSection />
            <FaqSection />
            <StoreLocationSection />
          </main>
          <Footer />
          <AdminDrawer />
        </div>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
