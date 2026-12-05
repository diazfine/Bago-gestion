import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CreditCard,
  Eye,
  FileCheck2,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Warehouse,
  XCircle,
} from 'lucide-react';
import { useAdminLogistics } from '../context/ManagementEcosystemContext';
import {
  LogisticsOrder,
  ManagedClient,
  ManagedDriver,
  VehicleCode,
} from '../types/management';
import {
  VEHICLE_CATALOG,
  VEHICLE_CATEGORIES_LIST,
  evaluateDriverCniCompliance,
  formatXOF,
} from '../utils/pricingEngine';

type AdminTab = 'fleet_docs' | 'logistics_map' | 'clients_moderation';

const STATUS_LABELS: Record<LogisticsOrder['status'], string> = {
  searching_driver: 'Recherche chauffeur',
  driver_assigned: 'Chauffeur assigné',
  en_route_pickup: 'En route enlèvement',
  loading: 'Chargement',
  in_transit: 'En transit',
  unloading: 'Déchargement',
  driver_completed: 'Arrivé destination',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

const SENEGAL_MAP_BOUNDS = {
  minLat: 13.8,
  maxLat: 15.2,
  minLng: -17.65,
  maxLng: -15.65,
};

function projectCoordsToPercent([lat, lng]: [number, number]): { x: number; y: number } {
  const x =
    ((lng - SENEGAL_MAP_BOUNDS.minLng) /
      (SENEGAL_MAP_BOUNDS.maxLng - SENEGAL_MAP_BOUNDS.minLng)) *
    100;
  const y =
    100 -
    ((lat - SENEGAL_MAP_BOUNDS.minLat) /
      (SENEGAL_MAP_BOUNDS.maxLat - SENEGAL_MAP_BOUNDS.minLat)) *
      100;
  return {
    x: Math.max(6, Math.min(94, x)),
    y: Math.max(8, Math.min(92, y)),
  };
}

export const AdministrationPage: React.FC = () => {
  const { drivers, clients, orders, warehouses, incidents, actions } = useAdminLogistics();
  const [activeTab, setActiveTab] = useState<AdminTab>('fleet_docs');

  // Filtres Flotte & Documents
  const [vehicleFilter, setVehicleFilter] = useState<'all' | VehicleCode>('all');
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [driverSearch, setDriverSearch] = useState<string>('');
  const [selectedDriverId, setSelectedDriverId] = useState<string>(drivers[0]?.id || '');
  const [rejectNote, setRejectNote] = useState<string>('');
  const [cniDraftNumber, setCniDraftNumber] = useState<string>('');

  // Logistique & Modération
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [reassignDriverId, setReassignDriverId] = useState<string>('');
  const [cancelReason, setCancelReason] = useState<string>(
    'Indisponibilité véhicule / demande client'
  );
  const [emergencyNote, setEmergencyNote] = useState<string>('');

  // Clients
  const [clientSearch, setClientSearch] = useState<string>('');
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [blockReason, setBlockReason] = useState<string>(
    'Non-respect des conditions de transport'
  );

  const filteredDrivers = useMemo(() => {
    const q = driverSearch.trim().toLowerCase();
    return drivers.filter((d) => {
      if (vehicleFilter !== 'all' && d.vehicleCode !== vehicleFilter) return false;
      if (onlineFilter === 'online' && !d.isOnline) return false;
      if (onlineFilter === 'offline' && d.isOnline) return false;
      if (
        q &&
        !d.fullName.toLowerCase().includes(q) &&
        !d.vehiclePlate.toLowerCase().includes(q) &&
        !d.documents.cni.number.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [drivers, vehicleFilter, onlineFilter, driverSearch]);

  const selectedDriver: ManagedDriver | undefined =
    drivers.find((d) => d.id === selectedDriverId) || filteredDrivers[0] || drivers[0];

  const cniCompliance = useMemo(
    () => (selectedDriver ? evaluateDriverCniCompliance(selectedDriver) : null),
    [selectedDriver]
  );

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled'),
    [orders]
  );

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || activeOrders[0] || orders[0];

  const compatibleDrivers = useMemo(() => {
    if (!selectedOrder) return [];
    return drivers.filter(
      (d) =>
        d.verificationStatus === 'approved' &&
        d.vehicleCode === selectedOrder.vehicleCode
    );
  }, [drivers, selectedOrder]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  const selectedClient: ManagedClient | undefined =
    clients.find((c) => c.id === selectedClientId) || filteredClients[0];

  const selectedClientOrders = useMemo(() => {
    if (!selectedClient) return [];
    return orders.filter(
      (o) =>
        o.clientId === selectedClient.id ||
        o.clientName.toLowerCase() === selectedClient.fullName.toLowerCase()
    );
  }, [orders, selectedClient]);

  const openIncidentsCount = incidents.filter((i) => i.status !== 'resolved').length;
  const pendingDriversCount = drivers.filter((d) => d.verificationStatus === 'pending').length;

  return (
    <div className="space-y-6">
      {/* En-tête Administration Opérationnelle & Logistique Terrain */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium">
            Route /administration · Logistique quotidienne, validation dossiers & suivi courses
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2240] mt-1">
            Administration Opérationnelle & Logistique Terrain
          </h1>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {drivers.length} transporteurs ({pendingDriversCount} dossiers à valider) ·{' '}
            {activeOrders.length} courses actives · {openIncidentsCount} alerte(s) urgence
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('fleet_docs')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'fleet_docs'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <FileCheck2 className="w-4 h-4 text-[#FF8C00]" />
            <span>Chauffeurs & Flottes ({drivers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logistics_map')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'logistics_map'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4 text-[#FF8C00]" />
            <span>Courses en direct ({activeOrders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('clients_moderation')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'clients_moderation'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-[#FF8C00]" />
            <span>Clients & Support ({clients.length})</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ONGLET 1 : FLOTTES (6 CATÉGORIES) & VALIDATION DOSSIERS CHAUFFEURS  */}
      {/* =================================================================== */}
      {activeTab === 'fleet_docs' && (
        <div className="space-y-5">
          {/* Barre des 6 catégories de véhicules alignées Bago */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <button
              type="button"
              onClick={() => setVehicleFilter('all')}
              className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                vehicleFilter === 'all'
                  ? 'bg-[#0B2240] text-white border-[#0B2240]'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold opacity-80 truncate">
                Toutes flottes
              </div>
              <div className="text-lg font-extrabold mt-0.5 tabular-nums">
                {drivers.length}
              </div>
            </button>

            {VEHICLE_CATEGORIES_LIST.map((cat) => {
              const count = drivers.filter((d) => d.vehicleCode === cat.code).length;
              const isSelected = vehicleFilter === cat.code;
              return (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() => setVehicleFilter(cat.code)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#0B2240] text-white border-[#0B2240]'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-[#FF8C00]'
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">{cat.displayName}</div>
                  <div className="text-[10px] opacity-65 font-mono truncate">{cat.code}</div>
                  <div className="text-base font-extrabold mt-1 text-[#FF8C00] tabular-nums">
                    {count}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Liste des chauffeurs */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0B2240]">Flotte Transporteurs</h2>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-[11px] font-semibold">
                  {(['all', 'online', 'offline'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOnlineFilter(st)}
                      className={`px-2 py-1 rounded-md cursor-pointer ${
                        onlineFilter === st
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {st === 'all' ? 'Tous' : st === 'online' ? 'En ligne' : 'Hors ligne'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={driverSearch}
                  onChange={(e) => setDriverSearch(e.target.value)}
                  placeholder="Nom, immatriculation ou n° CNI..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto pr-1">
                {filteredDrivers.map((drv) => {
                  const isSel = selectedDriver?.id === drv.id;
                  return (
                    <button
                      key={drv.id}
                      type="button"
                      onClick={() => {
                        setSelectedDriverId(drv.id);
                        setCniDraftNumber(drv.documents.cni.number);
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors cursor-pointer ${
                        isSel ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={drv.photoUrl}
                            alt={drv.fullName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 truncate">
                              {drv.fullName}
                            </div>
                            <div className="text-xs font-semibold text-[#0B2240] truncate">
                              {VEHICLE_CATALOG[drv.vehicleCode].displayName} ·{' '}
                              <span className="font-mono text-slate-600">
                                {drv.vehiclePlate}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {drv.currentLocationName}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0 text-[11px]">
                          <div
                            className={`font-bold ${
                              drv.isOnline ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {drv.isOnline ? 'En ligne' : 'Hors ligne'}
                          </div>
                          <div
                            className={`mt-0.5 font-semibold ${
                              drv.verificationStatus === 'approved'
                                ? 'text-[#0B2240]'
                                : drv.verificationStatus === 'rejected'
                                ? 'text-red-700'
                                : 'text-[#FF8C00]'
                            }`}
                          >
                            {drv.verificationStatus === 'approved'
                              ? 'Dossier validé'
                              : drv.verificationStatus === 'rejected'
                              ? 'Dossier refusé'
                              : 'À valider'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredDrivers.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Aucun chauffeur pour ces filtres.
                  </p>
                )}
              </div>
            </div>

            {/* Panneau de contrôle CNI (n° + Recto/Verso obligatoires) + Permis + Carte grise */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
              {selectedDriver && cniCompliance ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[#0B2240]">
                        {selectedDriver.fullName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedDriver.companyName || 'Transporteur indépendant'} ·{' '}
                        {selectedDriver.phone} ·{' '}
                        <strong>
                          {VEHICLE_CATALOG[selectedDriver.vehicleCode].displayName}
                        </strong>{' '}
                        ({selectedDriver.vehicleModel})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => actions.toggleDriverOnline(selectedDriver.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedDriver.isOnline
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-[#0B2240] text-white hover:bg-[#133158]'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                      <span>
                        {selectedDriver.isOnline ? 'Passer Hors ligne' : 'Passer En ligne'}
                      </span>
                    </button>
                  </div>

                  {/* Alerte conformité CNI obligatoire pour Moto (2 Roues) & Tricycle Cargo */}
                  {cniCompliance.isTwoOrThreeWheeler && (
                    <div
                      className={`p-3.5 rounded-lg border text-xs ${
                        cniCompliance.isComplete
                          ? 'bg-slate-50 border-slate-200 text-slate-800'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold">
                        <CreditCard className="w-4 h-4 text-[#FF8C00] shrink-0" />
                        <span>
                          Contrôle CNI obligatoire ({VEHICLE_CATALOG[selectedDriver.vehicleCode].displayName}) :
                          Numéro CNI + Photo Recto + Photo Verso requis
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-4 text-[11px] font-semibold">
                        <span>
                          Numéro CNI : {cniCompliance.hasCniNumber ? 'Renseigné' : 'Manquant'}
                        </span>
                        <span>
                          Photo Recto : {cniCompliance.hasRectoPhoto ? 'Fournie' : 'Manquante'}
                        </span>
                        <span>
                          Photo Verso : {cniCompliance.hasVersoPhoto ? 'Fournie' : 'Manquante'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Section dédiée CNI : Numéro + Recto + Verso */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-[#0B2240]">
                          1. Carte Nationale d’Identité (CNI) — Recto & Verso
                        </h4>
                        <div className="text-[11px] text-slate-500">
                          Expire le {selectedDriver.documents.cni.expiryDate} · Statut global :{' '}
                          <strong className="text-slate-800">
                            {selectedDriver.documents.cni.status === 'approved'
                              ? 'Validée'
                              : selectedDriver.documents.cni.status === 'rejected'
                              ? 'Rejetée'
                              : 'En attente'}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={
                            cniDraftNumber && selectedDriver.id === selectedDriverId
                              ? cniDraftNumber
                              : selectedDriver.documents.cni.number
                          }
                          onChange={(e) => {
                            setCniDraftNumber(e.target.value);
                            actions.updateDriverCniNumber(selectedDriver.id, e.target.value);
                          }}
                          placeholder="N° CNI"
                          aria-label="Numéro de CNI"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono w-44"
                        />
                      </div>
                    </div>

                    {selectedDriver.documents.cni.rejectionReason && (
                      <div className="text-xs text-red-700 font-semibold">
                        Motif de rejet : {selectedDriver.documents.cni.rejectionReason}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* CNI RECTO */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">Photo CNI Recto</span>
                          <span
                            className={`font-semibold ${
                              selectedDriver.documents.cni.rectoStatus === 'approved'
                                ? 'text-emerald-700'
                                : selectedDriver.documents.cni.rectoStatus === 'rejected'
                                ? 'text-red-700'
                                : 'text-[#FF8C00]'
                            }`}
                          >
                            {selectedDriver.documents.cni.rectoStatus === 'approved'
                              ? 'Validé'
                              : selectedDriver.documents.cni.rectoStatus === 'rejected'
                              ? 'Rejeté'
                              : 'À vérifier'}
                          </span>
                        </div>
                        {selectedDriver.documents.cni.rectoPhotoUrl ? (
                          <img
                            src={selectedDriver.documents.cni.rectoPhotoUrl}
                            alt="CNI Recto"
                            referrerPolicy="no-referrer"
                            className="w-full h-32 object-cover rounded-lg border border-slate-200"
                          />
                        ) : (
                          <div className="w-full h-32 rounded-lg border border-dashed border-amber-400 bg-amber-50 flex flex-col items-center justify-center text-xs text-amber-800 font-semibold">
                            <ShieldAlert className="w-5 h-5 mb-1" />
                            <span>Photo CNI Recto manquante</span>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!selectedDriver.documents.cni.rectoPhotoUrl}
                            onClick={() =>
                              actions.reviewDriverCniSide(
                                selectedDriver.id,
                                'recto',
                                'approved'
                              )
                            }
                            className="py-1.5 rounded-lg bg-emerald-600 disabled:opacity-40 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Valider Recto</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              actions.reviewDriverCniSide(
                                selectedDriver.id,
                                'recto',
                                'rejected',
                                rejectNote || 'CNI Recto illisible'
                              )
                            }
                            className="py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rejeter Recto</span>
                          </button>
                        </div>
                      </div>

                      {/* CNI VERSO */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">Photo CNI Verso</span>
                          <span
                            className={`font-semibold ${
                              selectedDriver.documents.cni.versoStatus === 'approved'
                                ? 'text-emerald-700'
                                : selectedDriver.documents.cni.versoStatus === 'rejected'
                                ? 'text-red-700'
                                : 'text-[#FF8C00]'
                            }`}
                          >
                            {selectedDriver.documents.cni.versoStatus === 'approved'
                              ? 'Validé'
                              : selectedDriver.documents.cni.versoStatus === 'rejected'
                              ? 'Rejeté'
                              : 'À vérifier'}
                          </span>
                        </div>
                        {selectedDriver.documents.cni.versoPhotoUrl ? (
                          <img
                            src={selectedDriver.documents.cni.versoPhotoUrl}
                            alt="CNI Verso"
                            referrerPolicy="no-referrer"
                            className="w-full h-32 object-cover rounded-lg border border-slate-200"
                          />
                        ) : (
                          <div className="w-full h-32 rounded-lg border border-dashed border-red-300 bg-red-50 flex flex-col items-center justify-center text-xs text-red-700 font-semibold">
                            <ShieldAlert className="w-5 h-5 mb-1" />
                            <span>Photo CNI Verso manquante (obligatoire)</span>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!selectedDriver.documents.cni.versoPhotoUrl}
                            onClick={() =>
                              actions.reviewDriverCniSide(
                                selectedDriver.id,
                                'verso',
                                'approved'
                              )
                            }
                            className="py-1.5 rounded-lg bg-emerald-600 disabled:opacity-40 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Valider Verso</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              actions.reviewDriverCniSide(
                                selectedDriver.id,
                                'verso',
                                'rejected',
                                rejectNote || 'CNI Verso absente ou floue'
                              )
                            }
                            className="py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rejeter Verso</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Motif optionnel de rejet */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Motif de rejet des pièces (optionnel)
                    </label>
                    <input
                      type="text"
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      placeholder="Ex: Photo floue, document expiré ou face verso manquante"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>

                  {/* Permis & Carte Grise */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(
                      [
                        { key: 'permis', title: '2. Permis de conduire' },
                        { key: 'carteGrise', title: '3. Carte Grise véhicule' },
                      ] as const
                    ).map(({ key, title }) => {
                      const doc = selectedDriver.documents[key];
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between space-y-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-xs font-bold text-[#0B2240]">
                                {title}
                              </span>
                              <span
                                className={`text-[11px] font-bold ${
                                  doc.status === 'approved'
                                    ? 'text-emerald-700'
                                    : doc.status === 'rejected'
                                    ? 'text-red-700'
                                    : 'text-[#FF8C00]'
                                }`}
                              >
                                {doc.status === 'approved'
                                  ? 'Validé'
                                  : doc.status === 'rejected'
                                  ? 'Rejeté'
                                  : 'En attente'}
                              </span>
                            </div>

                            <img
                              src={doc.photoUrl}
                              alt={title}
                              referrerPolicy="no-referrer"
                              className="w-full h-24 object-cover rounded-lg border border-slate-200 mb-2"
                            />
                            <div className="text-[11px] font-mono text-slate-700">
                              N° {doc.number}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Expire le {doc.expiryDate}
                            </div>
                            {doc.rejectionReason && (
                              <div className="text-[11px] text-red-600 font-semibold mt-1">
                                Motif : {doc.rejectionReason}
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                actions.reviewDriverDocument(
                                  selectedDriver.id,
                                  key,
                                  'approved'
                                )
                              }
                              className="py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Valider</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                actions.reviewDriverDocument(
                                  selectedDriver.id,
                                  key,
                                  'rejected',
                                  rejectNote || 'Pièce non conforme'
                                )
                              }
                              className="py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Rejeter</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Aucun chauffeur sélectionné.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 2 : SUIVI COURSES EN DIRECT, AFFECTATION & SUPPORT TERRAIN   */}
      {/* =================================================================== */}
      {activeTab === 'logistics_map' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF8C00]" />
                <span>Carte Logistique Temps Réel (Corridors Sénégal)</span>
              </h2>
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                {drivers.filter((d) => d.isOnline).length} véhicules en ligne
              </span>
            </div>

            <div className="relative h-80 w-full rounded-xl overflow-hidden bg-gradient-to-br from-[#0B2240] via-[#133158] to-[#0A1D36] border border-slate-800">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {activeOrders.map((ord) => {
                  const p1 = projectCoordsToPercent(ord.pickupCoords);
                  const p2 = projectCoordsToPercent(ord.deliveryCoords);
                  return (
                    <line
                      key={ord.id}
                      x1={`${p1.x}%`}
                      y1={`${p1.y}%`}
                      x2={`${p2.x}%`}
                      y2={`${p2.y}%`}
                      stroke={ord.id === selectedOrder?.id ? '#FF8C00' : '#38BDF8'}
                      strokeWidth={ord.id === selectedOrder?.id ? 3 : 1.5}
                      strokeDasharray="6 4"
                    />
                  );
                })}
              </svg>

              {warehouses.map((wh) => {
                const pos = projectCoordsToPercent(wh.coords);
                return (
                  <div
                    key={wh.id}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    title={`${wh.title} (${wh.occupancyPercent}% occupé)`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-slate-800/90 text-white text-[10px] font-semibold border border-white/30"
                  >
                    Dépôt {wh.city}
                  </div>
                );
              })}

              {drivers
                .filter((d) => d.isOnline)
                .map((drv) => {
                  const pos = projectCoordsToPercent(drv.currentCoords);
                  return (
                    <div
                      key={drv.id}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                      title={`${drv.fullName} · ${VEHICLE_CATALOG[drv.vehicleCode].displayName}`}
                      className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-emerald-500 text-[#0B2240] text-[10px] font-bold border border-white"
                    >
                      {drv.fullName.split(' ')[0]}
                    </div>
                  );
                })}

              {activeOrders.map((ord) => {
                const pos = projectCoordsToPercent(ord.pickupCoords);
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                      selectedOrder?.id === ord.id
                        ? 'bg-[#FF8C00] text-[#0B2240] border-white scale-110 z-20'
                        : 'bg-white text-slate-900 border-slate-300 z-10'
                    }`}
                  >
                    {ord.id} · {ord.zoneCity}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-slate-100">
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => setSelectedOrderId(ord.id)}
                  className={`w-full text-left p-3 rounded-lg flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors ${
                    selectedOrder?.id === ord.id ? 'bg-amber-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      <span className="font-mono text-[#0B2240]">{ord.id}</span> ·{' '}
                      {ord.cargoType} ({VEHICLE_CATALOG[ord.vehicleCode].displayName})
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ord.pickupLocation} → {ord.deliveryLocation} ·{' '}
                      <span className="tabular-nums">{ord.distanceKm} km</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px]">
                    <div className="font-semibold text-slate-700">
                      {ord.assignedDriverName || 'Non assigné'}
                    </div>
                    <div className="font-bold text-[#0B2240]">
                      {STATUS_LABELS[ord.status]}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            {selectedOrder && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0B2240]">
                    Pilotage Course {selectedOrder.id}
                  </h3>
                  <span className="text-xs font-extrabold text-[#FF8C00] tabular-nums">
                    {formatXOF(selectedOrder.totalPriceXOF)}
                  </span>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    Affecter / Réaffecter ({VEHICLE_CATALOG[selectedOrder.vehicleCode].displayName})
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={reassignDriverId}
                      onChange={(e) => setReassignDriverId(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="">Choisir un chauffeur validé...</option>
                      {compatibleDrivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.fullName} ({d.vehiclePlate}) ·{' '}
                          {d.isOnline ? 'En ligne' : 'Hors ligne'}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!reassignDriverId}
                      onClick={() => {
                        if (reassignDriverId) {
                          actions.reassignOrderDriver(selectedOrder.id, reassignDriverId);
                        }
                      }}
                      className="px-3 py-2 rounded-lg bg-[#0B2240] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Affecter</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Avancement opérationnel
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'en_route_pickup',
                        'loading',
                        'in_transit',
                        'unloading',
                        'delivered',
                      ] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => actions.advanceOrderStatus(selectedOrder.id, st)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          selectedOrder.status === st
                            ? 'bg-[#FF8C00] text-[#0B2240]'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {STATUS_LABELS[st]}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedOrder.status !== 'cancelled' &&
                  selectedOrder.status !== 'delivered' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <label className="block text-xs font-semibold text-red-700">
                        Annulation opérationnelle
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            actions.cancelOrderAdmin(selectedOrder.id, cancelReason)
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <Warehouse className="w-4 h-4 text-[#FF8C00]" />
                <span>Dépôts & Hangars Relais</span>
              </h3>
              <div className="divide-y divide-slate-100">
                {warehouses.map((wh) => (
                  <div
                    key={wh.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{wh.title}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {wh.surfaceM2} m² · Occupation {wh.occupancyPercent}%
                      </div>
                    </div>
                    <select
                      value={wh.status}
                      onChange={(e) =>
                        actions.updateWarehouseStatus(
                          wh.id,
                          e.target.value as typeof wh.status
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold bg-slate-50"
                    >
                      <option value="operational">Opérationnel</option>
                      <option value="full">Complet</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-red-200 p-4 space-y-3">
              <h3 className="text-sm font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Support Opérationnel & Urgences</span>
              </h3>
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-3 rounded-lg bg-red-50/50 border border-red-100 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-red-900">
                      {inc.id} · Course {inc.orderId}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        inc.status === 'resolved' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {inc.status === 'resolved' ? 'Résolu' : 'Urgence active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{inc.description}</p>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <a
                      href={`tel:${inc.reporterPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 font-bold text-[#0B2240] underline"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Appeler {inc.reporterName}</span>
                    </a>
                    {inc.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() =>
                          actions.resolveEmergencyIncident(
                            inc.id,
                            emergencyNote || 'Assistance téléphonique & client informé'
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Clôturer
                      </button>
                    )}
                  </div>
                  {inc.status !== 'resolved' && (
                    <input
                      type="text"
                      value={emergencyNote}
                      onChange={(e) => setEmergencyNote(e.target.value)}
                      placeholder="Note de résolution..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-red-200 text-xs bg-white"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 3 : COMPTES CLIENTS & SUPPORT OPÉRATIONNEL                   */}
      {/* =================================================================== */}
      {activeTab === 'clients_moderation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Rechercher un client par nom, téléphone ou ville..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>

            <div className="divide-y divide-slate-100">
              {filteredClients.map((cli) => (
                <button
                  key={cli.id}
                  type="button"
                  onClick={() => setSelectedClientId(cli.id)}
                  className={`w-full text-left p-3 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    selectedClient?.id === cli.id ? 'bg-amber-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{cli.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {cli.phone} · {cli.city} · {cli.totalOrdersCount} commandes
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-bold ${
                        cli.status === 'active' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {cli.status === 'active' ? 'Actif' : 'Bloqué'}
                    </span>
                    <Eye className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            {selectedClient ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0B2240]">
                      {selectedClient.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Inscrit le {selectedClient.createdAt} · Dépenses :{' '}
                      <strong className="text-slate-900">
                        {formatXOF(selectedClient.totalSpentXOF)}
                      </strong>
                    </p>
                    {selectedClient.suspensionReason && (
                      <p className="text-xs text-red-700 font-semibold mt-1">
                        Motif du blocage : {selectedClient.suspensionReason}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      actions.toggleClientBlockStatus(selectedClient.id, blockReason)
                    }
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedClient.status === 'active'
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {selectedClient.status === 'active' ? (
                      <>
                        <Ban className="w-4 h-4" />
                        <span>Bloquer le compte</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Débloquer le compte</span>
                      </>
                    )}
                  </button>
                </div>

                {selectedClient.status === 'active' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Motif de suspension (si blocage)
                    </label>
                    <input
                      type="text"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-bold text-slate-500 mb-2">
                    Historique des commandes ({selectedClientOrders.length})
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {selectedClientOrders.length > 0 ? (
                      selectedClientOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="py-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900">
                              <span className="font-mono text-[#0B2240]">{ord.id}</span> ·{' '}
                              {ord.cargoType}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {ord.pickupLocation} → {ord.deliveryLocation} · {ord.createdAt}
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="text-xs font-bold text-[#0B2240]">
                              {formatXOF(ord.totalPriceXOF)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {STATUS_LABELS[ord.status]}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 py-4">
                        Aucune commande récente enregistrée pour ce compte.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Sélectionnez un compte client.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
