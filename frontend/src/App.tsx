import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { MarketSelectorModal } from './components/MarketSelectorModal';
import { Navbar } from './components/Navbar';
import { LoadingState } from './components/StateViews';
import { AuthProvider } from './context/AuthContext';
import { MarketProvider } from './context/MarketContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';

const SmartphonesPage = lazy(() =>
  import('./pages/SmartphonesPage').then((m) => ({ default: m.SmartphonesPage }))
);
const SmartphoneDetailPage = lazy(() =>
  import('./pages/SmartphoneDetailPage').then((m) => ({ default: m.SmartphoneDetailPage }))
);
const BrandsPage = lazy(() =>
  import('./pages/BrandsPage').then((m) => ({ default: m.BrandsPage }))
);
const BrandDetailPage = lazy(() =>
  import('./pages/BrandDetailPage').then((m) => ({ default: m.BrandDetailPage }))
);
const MarketsPage = lazy(() =>
  import('./pages/MarketsPage').then((m) => ({ default: m.MarketsPage }))
);
const MarketDetailPage = lazy(() =>
  import('./pages/MarketDetailPage').then((m) => ({ default: m.MarketDetailPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const PriceTrendsPage = lazy(() =>
  import('./pages/PriceTrendsPage').then((m) => ({ default: m.PriceTrendsPage }))
);
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MarketProvider>
          <SocketProvider>
            <BrowserRouter>
              <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-navy-950 dark:text-slate-100">
                <Navbar />
                <MarketSelectorModal />
                <main className="flex-1">
                  <Suspense fallback={<LoadingState message="Loading view..." />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/smartphones" element={<SmartphonesPage />} />
                      <Route path="/smartphones/:slug" element={<SmartphoneDetailPage />} />
                      <Route path="/brands" element={<BrandsPage />} />
                      <Route path="/brands/:slug" element={<BrandDetailPage />} />
                      <Route path="/markets" element={<MarketsPage />} />
                      <Route path="/markets/:slug" element={<MarketDetailPage />} />
                      <Route path="/compare" element={<ComparePage />} />
                      <Route path="/trends" element={<PriceTrendsPage />} />
                      <Route path="/search" element={<SearchPage />} />
                      <Route path="/auth" element={<AuthPage />} />
                      <Route path="/account" element={<AccountPage />} />
                      <Route path="/admin" element={<AdminPage />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
              </div>
            </BrowserRouter>
          </SocketProvider>
        </MarketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
