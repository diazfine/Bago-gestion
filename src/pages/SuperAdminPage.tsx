import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Globe,
  KeyRound,
  Lock,
  Plus,
  Search,
  ServerCog,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCog,
} from 'lucide-react';
import { useSuperAdminSystem } from '../context/ManagementEcosystemContext';
import {
  BackofficeRoleCode,
  RouteSpace,
  SecurityAuditLog,
  SystemConfigState,
} from '../types/management';

type SuperAdminTab = 'accounts_rbac' | 'system_integrations' | 'security_audit';

const ALL_SPACES: { code: RouteSpace; label: string }[] = [
  { code: 'administrateur', label: '/administrateur' },
  { code: 'administration', label: '/administration' },
  { code: 'direction', label: '/direction' },
  { code: 'finances', label: '/finances' },
  { code: 'controle-apps', label: '/controle-apps' },
];

export const SuperAdminPage: React.FC = () => {
  const {
    backofficeUsers,
    systemConfig,
    auditLogs,
    firestoreSchema,
    platformCounts,
    actions,
  } = useSuperAdminSystem();

  const [activeTab, setActiveTab] = useState<SuperAdminTab>('accounts_rbac');

  // Création d'un compte back-office
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('+221 77 ');
  const [newRoleCode, setNewRoleCode] = useState<BackofficeRoleCode>('admin_logistique');
  const [newAllowedSpaces, setNewAllowedSpaces] = useState<RouteSpace[]>(['administration']);
  const [userCreatedNotice, setUserCreatedNotice] = useState<string | null>(null);

  // Brouillon des paramètres système & intégrations
  const [draftConfig, setDraftConfig] = useState<SystemConfigState>(systemConfig);
  const [configSavedNotice, setConfigSavedNotice] = useState<string | null>(null);

  // Filtres audit & sécurité
  const [auditDomain, setAuditDomain] = useState<'all' | RouteSpace>('all');
  const [auditSeverity, setAuditSeverity] = useState<'all' | SecurityAuditLog['severity']>('all');
  const [auditSearch, setAuditSearch] = useState('');

  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (auditDomain !== 'all' && log.domain !== auditDomain) return false;
      if (auditSeverity !== 'all' && log.severity !== auditSeverity) return false;
      if (
        q &&
        !log.summary.toLowerCase().includes(q) &&
        !log.actorName.toLowerCase().includes(q) &&
        !log.details.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, auditDomain, auditSeverity, auditSearch]);

  const handleToggleNewSpace = (space: RouteSpace) => {
    setNewAllowedSpaces((prev) =>
      prev.includes(space) ? prev.filter((s) => s !== space) : [...prev, space]
    );
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newAllowedSpaces.length === 0) return;
    actions.createBackofficeUser({
      fullName: newName,
      email: newEmail,
      phone: newPhone,
      roleCode: newRoleCode,
      allowedSpaces: newAllowedSpaces,
    });
    setUserCreatedNotice(`Compte créé pour ${newName.trim()}`);
    setNewName('');
    setNewEmail('');
    setNewPhone('+221 77 ');
    window.setTimeout(() => setUserCreatedNotice(null), 4000);
  };

  const handleToggleUserSpace = (userId: string, space: RouteSpace) => {
    const user = backofficeUsers.find((u) => u.id === userId);
    if (!user) return;
    const exists = user.allowedSpaces.includes(space);
    const nextSpaces = exists
      ? user.allowedSpaces.filter((s) => s !== space)
      : [...user.allowedSpaces, space];
    if (nextSpaces.length === 0) return;
    actions.updateBackofficeUser(userId, {
      allowedSpaces: nextSpaces,
      permissions: user.permissions,
      isActive: user.isActive,
      mfaEnabled: user.mfaEnabled,
      roleCode: user.roleCode,
      roleTitle: user.roleTitle,
    });
  };

  const handleSaveSystemConfig = (summaryNote: string) => {
    actions.updateSystemConfig(draftConfig, summaryNote);
    setConfigSavedNotice(summaryNote);
    window.setTimeout(() => setConfigSavedNotice(null), 4000);
  };

  const exportAuditCsv = () => {
    const header = [
      'ID',
      'Horodatage',
      'Domaine',
      'Severite',
      'Acteur',
      'Role',
      'Resume',
      'Details',
    ].join(';');
    const rows = filteredAudits.map((a) =>
      [
        a.id,
        a.isoTimestamp,
        a.domain,
        a.severity,
        a.actorName,
        a.actorRole,
        a.summary.replace(/;/g, ','),
        a.details.replace(/;/g, ','),
      ].join(';')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bago-audit-securite-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* En-tête Super-Administrateur */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium">
            Route /administrateur · Contrôle suprême plateforme, droits RBAC & intégrations
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2240] mt-1">
            Super-Administrateur & Contrôle Technique Système
          </h1>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {backofficeUsers.length} comptes back-office · {platformCounts.drivers} chauffeurs ·{' '}
            {platformCounts.clients} clients · {platformCounts.orders} courses en base
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('accounts_rbac')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'accounts_rbac'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <UserCog className="w-4 h-4 text-[#FF8C00]" />
            <span>Comptes & Droits</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('system_integrations')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'system_integrations'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <ServerCog className="w-4 h-4 text-[#FF8C00]" />
            <span>Paramètres & Intégrations</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security_audit')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'security_audit'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-[#FF8C00]" />
            <span>Journaux & Sécurité ({auditLogs.length})</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ONGLET 1 : COMPTES UTILISATEURS BACK-OFFICE & RÔLES / DROITS        */}
      {/* =================================================================== */}
      {activeTab === 'accounts_rbac' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulaire création compte back-office */}
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Créer un compte back-office
              </h2>
              <Plus className="w-4 h-4 text-[#FF8C00]" />
            </div>

            {userCreatedNotice && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{userCreatedNotice}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Khadija Ndiaye"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0B2240]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email professionnel
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nom@bago.sn"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0B2240]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Téléphone
                </label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rôle attribué
                </label>
                <select
                  value={newRoleCode}
                  onChange={(e) => {
                    const role = e.target.value as BackofficeRoleCode;
                    setNewRoleCode(role);
                    if (role === 'super_admin') {
                      setNewAllowedSpaces([
                        'administrateur',
                        'administration',
                        'direction',
                        'finances',
                        'controle-apps',
                      ]);
                    } else if (role === 'admin_logistique') {
                      setNewAllowedSpaces(['administration']);
                    } else if (role === 'direction_generale') {
                      setNewAllowedSpaces(['direction']);
                    } else {
                      setNewAllowedSpaces(['finances']);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="super_admin">Super-Administrateur Système</option>
                  <option value="admin_logistique">Responsable Administration & Logistique</option>
                  <option value="direction_generale">Direction Générale</option>
                  <option value="responsable_finances">Responsable Finances & Comptabilité</option>
                </select>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Routes autorisées
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_SPACES.map((sp) => (
                    <label
                      key={sp.code}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={newAllowedSpaces.includes(sp.code)}
                        onChange={() => handleToggleNewSpace(sp.code)}
                      />
                      <span className="font-mono">{sp.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B2240] hover:bg-[#133158] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Créer le compte et générer UID Firebase
            </button>
          </form>

          {/* Matrice des comptes existants */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Matrice des Comptes Back-Office & Habilitations RBAC
              </h2>
              <span className="text-xs text-slate-500">
                Synchronisation Custom Claims prête pour Firebase Auth
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {backofficeUsers.map((user) => (
                <div key={user.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {user.fullName}
                      </div>
                      <div className="text-xs text-slate-600">
                        {user.roleTitle} · {user.email} ·{' '}
                        <span className="font-mono text-slate-500">{user.firebaseUid}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Dernière connexion : {user.lastLoginAt} · Créé le {user.createdAt}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          actions.updateBackofficeUser(user.id, {
                            allowedSpaces: user.allowedSpaces,
                            permissions: user.permissions,
                            isActive: user.isActive,
                            mfaEnabled: !user.mfaEnabled,
                            roleCode: user.roleCode,
                            roleTitle: user.roleTitle,
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          user.mfaEnabled
                            ? 'border-slate-300 bg-slate-50 text-slate-800'
                            : 'border-amber-300 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {user.mfaEnabled ? 'MFA actif' : 'MFA inactif'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          actions.updateBackofficeUser(user.id, {
                            allowedSpaces: user.allowedSpaces,
                            permissions: user.permissions,
                            isActive: !user.isActive,
                            mfaEnabled: user.mfaEnabled,
                            roleCode: user.roleCode,
                            roleTitle: user.roleTitle,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          user.isActive
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {user.isActive ? 'Compte actif' : 'Suspendu'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      Routes autorisées :
                    </span>
                    {ALL_SPACES.map((sp) => {
                      const enabled = user.allowedSpaces.includes(sp.code);
                      return (
                        <button
                          key={sp.code}
                          type="button"
                          onClick={() => handleToggleUserSpace(user.id, sp.code)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border cursor-pointer transition-colors ${
                            enabled
                              ? 'bg-[#0B2240] text-white border-[#0B2240]'
                              : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 2 : PARAMÈTRES TECHNIQUES & INTÉGRATIONS                     */}
      {/* =================================================================== */}
      {activeTab === 'system_integrations' && (
        <div className="space-y-6">
          {configSavedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Configuration appliquée et journalisée : {configSavedNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Future connexion commune Firebase */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#FF8C00]" />
                  <span>Intégration Firebase Commune (Client + Pro + Gestion)</span>
                </h2>
                <span className="text-xs font-semibold text-[#0B2240]">
                  {draftConfig.firebase.connectionStatus === 'connected'
                    ? 'Connecté'
                    : draftConfig.firebase.connectionStatus === 'ready_for_credentials'
                    ? 'Prêt pour clés'
                    : 'Schéma prêt'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Statut de raccordement
                  </label>
                  <select
                    value={draftConfig.firebase.connectionStatus}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: {
                          ...prev.firebase,
                          connectionStatus: e.target.value as SystemConfigState['firebase']['connectionStatus'],
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                  >
                    <option value="prepared_local">Préparation locale (mode unifié)</option>
                    <option value="ready_for_credentials">Prêt pour injection credentials</option>
                    <option value="connected">Connecté à Firebase Firestore</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Région Firestore
                  </label>
                  <input
                    type="text"
                    value={draftConfig.firebase.firestoreRegion}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: { ...prev.firebase, firestoreRegion: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Project ID cible
                  </label>
                  <input
                    type="text"
                    value={draftConfig.firebase.projectId}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: { ...prev.firebase, projectId: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Auth Domain
                  </label>
                  <input
                    type="text"
                    value={draftConfig.firebase.authDomain}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: { ...prev.firebase, authDomain: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.firebase.enableOfflinePersistence}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: {
                          ...prev.firebase,
                          enableOfflinePersistence: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>Persistance hors-ligne Firestore</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.firebase.syncUserClaimsOnRoleChange}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        firebase: {
                          ...prev.firebase,
                          syncUserClaimsOnRoleChange: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>Sync Custom Claims RBAC</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSaveSystemConfig('Configuration Firebase commune mise à jour')
                }
                className="px-4 py-2 rounded-lg bg-[#0B2240] text-white text-xs font-bold hover:bg-[#133158] cursor-pointer"
              >
                Enregistrer la configuration Firebase
              </button>
            </div>

            {/* 2. Google Maps & Paiements Mobiles */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#FF8C00]" />
                    <span>Google Maps & Géolocalisation</span>
                  </h2>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftConfig.googleMaps.enabled}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          googleMaps: { ...prev.googleMaps, enabled: e.target.checked },
                        }))
                      }
                    />
                    <span>Service actif</span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Pays</label>
                    <input
                      type="text"
                      value={draftConfig.googleMaps.defaultCountryCode}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          googleMaps: {
                            ...prev.googleMaps,
                            defaultCountryCode: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Rafraîch. GPS (s)
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={60}
                      value={draftConfig.googleMaps.liveGpsIntervalSeconds}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          googleMaps: {
                            ...prev.googleMaps,
                            liveGpsIntervalSeconds: Number(e.target.value) || 8,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Mode itinéraire
                    </label>
                    <select
                      value={draftConfig.googleMaps.distanceMatrixMode}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          googleMaps: {
                            ...prev.googleMaps,
                            distanceMatrixMode: e.target.value as 'driving' | 'driving_traffic',
                          },
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="driving_traffic">Trafic temps réel</option>
                      <option value="driving">Standard</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#FF8C00]" />
                  <span>Passerelles Paiements Mobiles (Wave & Orange Money)</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200 space-y-2">
                    <label className="flex items-center justify-between font-bold text-slate-900 cursor-pointer">
                      <span>Wave Sénégal Business</span>
                      <input
                        type="checkbox"
                        checked={draftConfig.mobilePayments.waveEnabled}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            mobilePayments: {
                              ...prev.mobilePayments,
                              waveEnabled: e.target.checked,
                            },
                          }))
                        }
                      />
                    </label>
                    <input
                      type="text"
                      value={draftConfig.mobilePayments.waveMerchantId}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          mobilePayments: {
                            ...prev.mobilePayments,
                            waveMerchantId: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 font-mono text-[11px]"
                    />
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 space-y-2">
                    <label className="flex items-center justify-between font-bold text-slate-900 cursor-pointer">
                      <span>Orange Money Sénégal</span>
                      <input
                        type="checkbox"
                        checked={draftConfig.mobilePayments.orangeMoneyEnabled}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            mobilePayments: {
                              ...prev.mobilePayments,
                              orangeMoneyEnabled: e.target.checked,
                            },
                          }))
                        }
                      />
                    </label>
                    <input
                      type="text"
                      value={draftConfig.mobilePayments.orangeMoneyMerchantCode}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          mobilePayments: {
                            ...prev.mobilePayments,
                            orangeMoneyMerchantCode: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 font-mono text-[11px]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleSaveSystemConfig(
                      'Intégrations Google Maps & Paiements Mobiles sauvegardées'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#0B2240] text-white text-xs font-bold hover:bg-[#133158] cursor-pointer"
                >
                  Appliquer Maps & Paiements
                </button>
              </div>
            </div>

            {/* 3. Paramètres généraux & Maintenance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#FF8C00]" />
                <span>Paramètres Généraux & Sécurité Plateforme</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Environnement
                  </label>
                  <select
                    value={draftConfig.general.environment}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        general: {
                          ...prev.general,
                          environment: e.target.value as 'production' | 'preproduction',
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                  >
                    <option value="production">Production</option>
                    <option value="preproduction">Pré-production</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Expiration session (minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={480}
                    value={draftConfig.general.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        general: {
                          ...prev.general,
                          sessionTimeoutMinutes: Number(e.target.value) || 60,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.general.enforceBackofficeMfa}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        general: {
                          ...prev.general,
                          enforceBackofficeMfa: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>Exiger la double authentification (MFA) pour le back-office</span>
                </label>

                <label className="flex items-center gap-2 font-semibold text-red-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.general.maintenanceMode}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        general: {
                          ...prev.general,
                          maintenanceMode: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>Activer le bandeau de maintenance global</span>
                </label>

                <input
                  type="text"
                  value={draftConfig.general.maintenanceMessage}
                  onChange={(e) =>
                    setDraftConfig((prev) => ({
                      ...prev,
                      general: {
                        ...prev.general,
                        maintenanceMessage: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSaveSystemConfig('Paramètres généraux & maintenance mis à jour')
                }
                className="px-4 py-2 rounded-lg bg-[#FF8C00] hover:bg-[#E07B00] text-[#0B2240] text-xs font-extrabold cursor-pointer"
              >
                Enregistrer les paramètres système
              </button>
            </div>

            {/* 4. Schéma Firestore partagé avec Bago Client & Bago Pro */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#FF8C00]" />
                  <span>Schéma Firestore Partagé (Bago Client & Bago Pro)</span>
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  v{draftConfig.general.ecosystemSchemaVersion}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-[11px]">
                      <th className="py-2 pr-3">Collection</th>
                      <th className="py-2 pr-3">Applications</th>
                      <th className="py-2 pr-3">Clé</th>
                      <th className="py-2">Synchronisation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {firestoreSchema.map((col) => (
                      <tr key={col.collection}>
                        <td className="py-2 pr-3 font-mono font-bold text-[#0B2240]">
                          {col.collection}
                        </td>
                        <td className="py-2 pr-3 text-slate-700">
                          {col.sharedWith.join(' · ')}
                        </td>
                        <td className="py-2 pr-3 font-mono text-slate-500">
                          {col.primaryKey}
                        </td>
                        <td className="py-2 text-slate-600">{col.syncStrategy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 3 : JOURNAUX D'AUDIT & SÉCURITÉ SYSTÈME                      */}
      {/* =================================================================== */}
      {activeTab === 'security_audit' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filtrer par action, acteur ou détail..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <select
                value={auditDomain}
                onChange={(e) => setAuditDomain(e.target.value as 'all' | RouteSpace)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="all">Tous les espaces</option>
                <option value="administrateur">/administrateur</option>
                <option value="administration">/administration</option>
                <option value="direction">/direction</option>
                <option value="finances">/finances</option>
                <option value="controle-apps">/controle-apps</option>
              </select>

              <select
                value={auditSeverity}
                onChange={(e) =>
                  setAuditSeverity(e.target.value as 'all' | SecurityAuditLog['severity'])
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="all">Toutes sévérités</option>
                <option value="info">Information</option>
                <option value="warning">Avertissement</option>
                <option value="critical">Critique</option>
              </select>
            </div>

            <button
              type="button"
              onClick={exportAuditCsv}
              className="px-4 py-2 rounded-lg bg-[#0B2240] text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#FF8C00]" />
              <span>Exporter CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                  <th className="py-2.5 pr-4">Heure</th>
                  <th className="py-2.5 pr-4">Espace</th>
                  <th className="py-2.5 pr-4">Niveau</th>
                  <th className="py-2.5 pr-4">Acteur</th>
                  <th className="py-2.5 pr-4">Événement</th>
                  <th className="py-2.5">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudits.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 pr-4 font-mono font-semibold text-[#0B2240]">
                      /{log.domain}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {log.severity === 'critical' ? (
                        <span className="inline-flex items-center gap-1 text-red-700 font-bold">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Critique</span>
                        </span>
                      ) : log.severity === 'warning' ? (
                        <span className="text-amber-700 font-semibold">Avertissement</span>
                      ) : (
                        <span className="text-slate-600">Info</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{log.actorName}</div>
                      <div className="text-[11px] text-slate-500">{log.actorRole}</div>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{log.summary}</td>
                    <td className="py-3 text-slate-600">{log.details}</td>
                  </tr>
                ))}
                {filteredAudits.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      Aucun journal ne correspond aux filtres sélectionnés.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
