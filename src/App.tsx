import React, { useState } from 'react';
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  BarChart3,
  Coins,
  Database,
  Menu,
  ServerCog,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import {
  ManagementEcosystemProvider,
  useFirebaseAuth,
  useGlobalBackofficeAuth,
} from './context/ManagementEcosystemContext';
import { RemoteAppControlProvider } from './context/RemoteAppControlContext';
import { RouteSpace } from './types/management';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { AdministrationPage } from './pages/AdministrationPage';
import { DirectionPage } from './pages/DirectionPage';
import { FinancesPage } from './pages/FinancesPage';
import { RemoteAppsControlPage } from './pages/RemoteAppsControlPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseAuthModal } from './components/FirebaseAuthModal';

const BAGO_LOGO_URL = '/assets/aistudio/Logo_BAGO_bleu_marine_et_orange_107d3c61.png';
const BAGO_PRO_LOGO_URL = '/assets/aistudio/BAGO_Pro_logo_orange_et_bleu_marine_c6c216e2.png';

interface SpaceNavConfig {
  space: RouteSpace;
  path: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

const SPACE_NAV_ITEMS: SpaceNavConfig[] = [
  {
    space: 'controle-apps',
    path: '/controle-apps',
    shortLabel: 'Contrôle Apps',
    title: 'Contrôle Client & Pro',
    subtitle: 'Pilotage /appConfig temps réel',
    icon: SlidersHorizontal,
  },
  {
    space: 'administrateur',
    path: '/administrateur',
    shortLabel: 'Super-Admin',
    title: 'Super-Administrateur',
    subtitle: 'Contrôle système & accès',
    icon: ServerCog,
  },
  {
    space: 'administration',
    path: '/administration',
    shortLabel: 'Administration',
    title: 'Administration Terrain',
    subtitle: 'Flottes, dossiers & courses',
    icon: Truck,
  },
  {
    space: 'direction',
    path: '/direction',
    shortLabel: 'Direction',
    title: 'Direction Stratégique',
    subtitle: 'KPIs & croissance réseau',
    icon: BarChart3,
  },
  {
    space: 'finances',
    path: '/finances',
    shortLabel: 'Finances',
    title: 'Finances & Comptabilité',
    subtitle: 'Tarifs, retraits & factures',
    icon: Coins,
  },
];

const RoleRouteGuard: React.FC<{
  requiredSpace: RouteSpace;
  activeUserId: string;
  children: React.ReactNode;
}> = ({ requiredSpace, activeUserId, children }) => {
  const { backofficeUsers } = useGlobalBackofficeAuth();
  const navigate = useNavigate();
  const currentUser =
    backofficeUsers.find((u) => u.id === activeUserId) || backofficeUsers[0];
  const spaceInfo = SPACE_NAV_ITEMS.find((s) => s.space === requiredSpace)!;

  if (!currentUser || !currentUser.isActive) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white border border-red-200 rounded-xl p-8 text-center">
        <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Compte back-office suspendu</h2>
        <p className="text-sm text-slate-600 mt-2">
          Ce compte utilisateur a été désactivé par le Super-Administrateur.
        </p>
      </div>
    );
  }

  if (!currentUser.allowedSpaces.includes(requiredSpace)) {
    const firstAllowed = currentUser.allowedSpaces[0];
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white border border-amber-200 rounded-xl p-8 text-center">
        <ShieldAlert className="w-10 h-10 text-[#FF8C00] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">
          Accès restreint à l’espace {spaceInfo.title}
        </h2>
        <p className="text-sm text-slate-600 mt-2">
          Le profil <strong>{currentUser.roleTitle}</strong> ({currentUser.fullName}) n’est
          pas habilité pour la route <span className="font-mono text-slate-800">{spaceInfo.path}</span>.
          Les droits d’accès sont gérés dans l’espace Super-Administrateur.
        </p>
        {firstAllowed && (
          <button
            type="button"
            onClick={() => navigate(`/${firstAllowed}`)}
            className="mt-5 px-4 py-2 rounded-lg bg-[#0B2240] text-white text-xs font-semibold hover:bg-[#133158] transition-colors cursor-pointer"
          >
            Aller vers /{firstAllowed}
          </button>
        )}
      </div>
    );
  }

  return <>{children}</>;
};

const UnifiedShell: React.FC = () => {
  const location = useLocation();
  const { backofficeUsers, maintenanceMode, maintenanceMessage, firebaseStatus } =
    useGlobalBackofficeAuth();
  const {
    firebaseUser,
    isAdminVerified,
    firestoreSyncActive,
    lastFirestoreError,
    syncSeedToFirestore,
  } = useFirebaseAuth();
  const [activeUserId, setActiveUserId] = useState<string>(
    backofficeUsers[0]?.id || 'bo-01'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const currentUser =
    backofficeUsers.find((u) => u.id === activeUserId) || backofficeUsers[0];
  const currentSpaceItem =
    SPACE_NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ||
    SPACE_NAV_ITEMS[1];

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 flex">
      {/* Sidebar Desktop + Drawer Mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-6">
          {/* Brand Logo */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <img src={encodeURI(`${import.meta.env.BASE_URL}assets/aistudio/Logo BAGO bleu marine et orange.png`)} alt="BAGO" className="h-10 w-10 object-contain rounded-lg shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#0B2240] truncate">
                  BAGO Gestion
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  Portail unifié · Sénégal
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Espaces Distincts */}
          <nav className="space-y-1.5" aria-label="Espaces de gestion BAGO">
            <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400">
              Espaces dédiés
            </div>
            {SPACE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isAllowed = currentUser?.allowedSpaces.includes(item.space);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-[#0B2240] text-white'
                        : isAllowed
                        ? 'text-slate-700 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-slate-50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isActive ? 'text-[#FF8C00]' : 'text-slate-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold leading-tight truncate">
                          {item.title}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 truncate ${
                            isActive ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Pied de sidebar : Cohérence Bago Client & Bago Pro + Firebase */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full text-left flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <img
              src={BAGO_PRO_LOGO_URL}
              alt="BAGO Pro"
              className="h-8 w-8 object-contain rounded shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#0B2240] truncate">
                Sync Bago Client & Pro
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {firebaseUser
                  ? firestoreSyncActive
                    ? 'bago-sn connecté'
                    : firebaseUser.email || 'Session Firebase'
                  : firebaseStatus === 'connected'
                  ? 'Firebase connecté'
                  : 'Connexion Firebase (bago-sn)'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract : 3 zones propres sur une ligne */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-6">
          {/* Zone 1 : Menu mobile + Titre/Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Ouvrir la navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
              <span className="font-extrabold text-[#0B2240]">BAGO</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-800">
                {currentSpaceItem.title}
              </span>
            </div>
          </div>

          {/* Zone 2 : Liens texte directs sur 1 ligne */}
          <nav className="hidden xl:flex items-center gap-6 text-xs font-semibold text-slate-600">
            {SPACE_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#0B2240] border-[#FF8C00]'
                      : 'border-transparent hover:text-[#0B2240]'
                  }`
                }
              >
                {item.shortLabel}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3 : Connexion Firebase + Sélecteur de profil back-office actif */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                firebaseUser
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-white text-[#0B2240] hover:bg-slate-50'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-[#FF8C00]" />
              <span className="hidden sm:inline">
                {firebaseUser
                  ? firebaseUser.email?.split('@')[0] || 'Firebase actif'
                  : 'Connexion Firebase'}
              </span>
            </button>
            <select
              value={activeUserId}
              onChange={(e) => setActiveUserId(e.target.value)}
              aria-label="Compte back-office actif"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-[#0B2240] outline-none focus:border-[#FF8C00] cursor-pointer max-w-[210px] truncate"
            >
              {backofficeUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.roleTitle} · {user.fullName}
                </option>
              ))}
            </select>
          </div>
        </header>

        {maintenanceMode && (
          <div className="bg-[#0B2240] text-white px-4 sm:px-6 py-2.5 text-xs flex items-center justify-between gap-4">
            <div>
              <span className="font-bold text-[#FF8C00] mr-2">Mode maintenance actif :</span>
              <span>{maintenanceMessage}</span>
            </div>
            <span className="text-[11px] text-slate-300 whitespace-nowrap shrink-0">
              Configurable dans /administrateur
            </span>
          </div>
        )}

        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
          <Routes>
            <Route path="/" element={<Navigate to="/controle-apps" replace />} />
            <Route
              path="/controle-apps"
              element={
                <RoleRouteGuard
                  requiredSpace="controle-apps"
                  activeUserId={activeUserId}
                >
                  <RemoteAppsControlPage
                    onOpenFirebaseAuth={() => setAuthModalOpen(true)}
                  />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/administrateur"
              element={
                <RoleRouteGuard
                  requiredSpace="administrateur"
                  activeUserId={activeUserId}
                >
                  <SuperAdminPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/administration"
              element={
                <RoleRouteGuard
                  requiredSpace="administration"
                  activeUserId={activeUserId}
                >
                  <AdministrationPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/direction"
              element={
                <RoleRouteGuard
                  requiredSpace="direction"
                  activeUserId={activeUserId}
                >
                  <DirectionPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/finances"
              element={
                <RoleRouteGuard
                  requiredSpace="finances"
                  activeUserId={activeUserId}
                >
                  <FinancesPage />
                </RoleRouteGuard>
              }
            />
            <Route path="*" element={<Navigate to="/controle-apps" replace />} />
          </Routes>
        </main>
      </div>

      <FirebaseAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        firebaseUser={firebaseUser}
        isAdminVerified={isAdminVerified}
        firestoreSyncActive={firestoreSyncActive}
        lastFirestoreError={lastFirestoreError}
        onSyncSeedToFirestore={syncSeedToFirestore}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ManagementEcosystemProvider>
        <RemoteAppControlProvider>
          <BrowserRouter>
            <UnifiedShell />
          </BrowserRouter>
        </RemoteAppControlProvider>
      </ManagementEcosystemProvider>
    </ErrorBoundary>
  );
}
