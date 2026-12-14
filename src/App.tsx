import React, { useEffect, useState } from 'react';
import {
  HashRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  Building2,
  CreditCard,
  HeartPulse,
  PawPrint,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CondolencePublicView } from './components/CondolencePublicView';
import { DuiCardSection } from './components/DuiCard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HealthView } from './components/HealthView';
import { MyPetsView } from './components/MyPetsView';
import { PetFormModal } from './components/PetFormModal';
import { PublicProfileView } from './components/PublicProfileView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { QrPlateView } from './components/QrPlateView';
import { SuperAdminView } from './components/SuperAdminView';
import { VetAdminView } from './components/VetAdminView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { syncOwnerPetToFirestore } from './services/firestoreService';
import { DuiFormat, PetProfile } from './types/pet';
import { calculateAnnualExpiration, toIsoDateString } from './utils/petLogic';
import { encodePetToQrParam } from './utils/qrCodec';
import {
  loadActivePetId,
  loadStoredPets,
  saveActivePetId,
  saveStoredPets,
} from './utils/storage';

type TabKey = 'dui' | 'salud' | 'qr' | 'mascotas' | 'veterinaria' | 'admin';

const OWNER_NAV_ITEMS: {
  key: 'dui' | 'salud' | 'qr' | 'mascotas';
  path: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'dui', path: '/', label: 'Mi DUI', icon: CreditCard },
  { key: 'salud', path: '/salud', label: 'Salud', icon: HeartPulse },
  { key: 'qr', path: '/qr', label: 'QR & Placa', icon: QrCode },
  { key: 'mascotas', path: '/mascotas', label: 'Mis Mascotas', icon: Users },
];

const DESKTOP_NAV_ITEMS: {
  key: TabKey;
  path: string;
  label: string;
}[] = [
  { key: 'dui', path: '/', label: 'Mi DUI' },
  { key: 'salud', path: '/salud', label: 'Salud' },
  { key: 'qr', path: '/qr', label: 'QR & Placa' },
  { key: 'mascotas', path: '/mascotas', label: 'Mis Mascotas' },
  { key: 'veterinaria', path: '/veterinaria', label: 'Veterinarias' },
  { key: 'admin', path: '/admin', label: 'Super Admin' },
];

interface OwnerShellProps {
  pets: PetProfile[];
  activePet: PetProfile;
  onSelectPet: (id: string) => void;
  onUpdatePet: (updated: PetProfile) => void;
}

const OwnerShell: React.FC<OwnerShellProps> = ({
  pets,
  activePet,
  onSelectPet,
  onUpdatePet,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isSuperAdmin } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [portalsMenuOpen, setPortalsMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    setPortalsMenuOpen(false);
  }, [location.pathname]);

  const activeTab: TabKey = location.pathname.startsWith('/veterinaria')
    ? 'veterinaria'
    : location.pathname.startsWith('/admin')
    ? 'admin'
    : location.pathname.startsWith('/salud')
    ? 'salud'
    : location.pathname.startsWith('/qr')
    ? 'qr'
    : location.pathname.startsWith('/mascotas')
    ? 'mascotas'
    : 'dui';

  const isAdminRoute = activeTab === 'veterinaria' || activeTab === 'admin';

  const persistAndSync = (updated: PetProfile) => {
    onUpdatePet(updated);
    if (user?.emailVerified) {
      void syncOwnerPetToFirestore(updated).catch((err) => {
        console.warn('Sincronización en segundo plano omitida:', err);
      });
    }
  };

  const handleOpenPublicPreview = () => {
    const token = encodePetToQrParam(activePet);
    navigate(`/p?d=${token}`);
  };

  const handleToggleLost = (nextLost: boolean) => {
    persistAndSync({
      ...activePet,
      isLost: nextLost,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChangeFormat = (nextFormat: DuiFormat) => {
    persistAndSync({
      ...activePet,
      duiFormat: nextFormat,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRenewAnnual = () => {
    const todayIso = toIsoDateString(new Date(), false);
    persistAndSync({
      ...activePet,
      issuedAt: todayIso,
      expiresAt: calculateAnnualExpiration(todayIso),
      validityYears: 1,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar: Clean single-line 3-zone header on desktop, compact 56px header on mobile */}
      <header className="no-print sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 lg:gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#1E3A8A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E3A8A] text-emerald-300">
              <PawPrint className="h-4 w-4" />
            </span>
            <span>HuellaCare</span>
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-5 xl:gap-6"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isCurrent = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`relative py-1 text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'text-[#1E3A8A]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {isCurrent && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-[2.5px] rounded-full bg-[#1E3A8A]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Contextual actions + Mobile portals drawer */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <PWAInstallButton />

            {/* Mobile/Tablet Portal Selector Button */}
            <button
              type="button"
              onClick={() => setPortalsMenuOpen((prev) => !prev)}
              aria-expanded={portalsMenuOpen}
              className={`lg:hidden inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                isAdminRoute
                  ? 'border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </button>

            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554] transition whitespace-nowrap shrink-0"
              >
                Editar DUI
              </button>
            )}

            {portalsMenuOpen && (
              <div className="lg:hidden absolute right-0 top-12 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50 space-y-1">
                <button
                  type="button"
                  onClick={() => navigate('/veterinaria')}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    activeTab === 'veterinaria'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="h-4 w-4 shrink-0" />
                  <span>Portal Veterinarias</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    activeTab === 'admin'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <p>Super Administrador</p>
                    {isSuperAdmin && (
                      <p className="text-[10px] font-medium opacity-80">Sesión verificada</p>
                    )}
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-5 pb-24 lg:pt-8 lg:pb-12">
        {activeTab === 'dui' && (
          <div className="space-y-5">
            <div className="no-print">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {activePet.duiFormat === 'impreso'
                  ? `DUI Impreso de ${activePet.name}`
                  : `DUI Digital de ${activePet.name}`}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                <span>
                  {activePet.municipality}, {activePet.department}
                </span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-xs text-[#1E3A8A] tabular-nums">
                  {activePet.duiNumber}
                </span>
              </p>
            </div>

            <DuiCardSection
              pet={activePet}
              onToggleLost={handleToggleLost}
              onChangeFormat={handleChangeFormat}
              onRenewAnnual={handleRenewAnnual}
              onEditPet={() => setIsEditModalOpen(true)}
              onOpenPublicPreview={handleOpenPublicPreview}
            />
          </div>
        )}

        {activeTab === 'salud' && (
          <HealthView pet={activePet} onUpdatePet={persistAndSync} />
        )}

        {activeTab === 'qr' && (
          <QrPlateView
            pet={activePet}
            onOpenPublicPreview={handleOpenPublicPreview}
          />
        )}

        {activeTab === 'mascotas' && (
          <MyPetsView
            pets={pets}
            activePetId={activePet.id}
            onSelectPet={onSelectPet}
            onEditActivePet={() => setIsEditModalOpen(true)}
          />
        )}

        {activeTab === 'veterinaria' && <VetAdminView localPets={pets} />}

        {activeTab === 'admin' && <SuperAdminView localPets={pets} />}
      </main>

      {/* Fixed Bottom Navigation Bar (Mobile & Tablet < lg; 64px height) */}
      <nav
        aria-label="Navegación inferior"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 h-16 items-center">
          {OWNER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.path)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition ${
                  isCurrent ? 'text-[#1E3A8A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-5 w-5 ${isCurrent ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Edit DUI Modal */}
      {isEditModalOpen && (
        <PetFormModal
          key={activePet.id + activePet.updatedAt}
          pet={activePet}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={persistAndSync}
        />
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  const [pets, setPets] = useState<PetProfile[]>(() => loadStoredPets());
  const [activePetId, setActivePetId] = useState<string>(() =>
    loadActivePetId(loadStoredPets())
  );

  useEffect(() => {
    saveStoredPets(pets);
  }, [pets]);

  useEffect(() => {
    if (activePetId) {
      saveActivePetId(activePetId);
    }
  }, [activePetId]);

  const activePet = pets.find((p) => p.id === activePetId) ?? pets[0];

  const handleUpdatePet = (updated: PetProfile) => {
    setPets((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  return (
    <ErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <Routes>
            <Route path="/p" element={<PublicProfileView localPets={pets} />} />
            <Route
              path="/condolencias"
              element={<CondolencePublicView localPets={pets} />}
            />
            <Route
              path="*"
              element={
                <OwnerShell
                  pets={pets}
                  activePet={activePet}
                  onSelectPet={setActivePetId}
                  onUpdatePet={handleUpdatePet}
                />
              }
            />
          </Routes>
        </HashRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
