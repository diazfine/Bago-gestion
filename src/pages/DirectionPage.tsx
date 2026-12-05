import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Compass,
  Map,
  Plus,
  Target,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useDirectionExecutive } from '../context/ManagementEcosystemContext';
import { StrategicDirective } from '../types/management';
import { VEHICLE_CATEGORIES_LIST, formatXOF } from '../utils/pricingEngine';

type DirectionTab = 'strategic_kpis' | 'growth_network' | 'decision_boards';

export const DirectionPage: React.FC = () => {
  const {
    drivers,
    clients,
    driversCount,
    onlineDriversCount,
    approvedDriversCount,
    clientsCount,
    orders,
    zoneMetrics,
    vehicleBreakdown,
    growthSeries,
    strategicDirectives,
    actions,
  } = useDirectionExecutive();

  const [activeTab, setActiveTab] = useState<DirectionTab>('strategic_kpis');

  // Nouvelle orientation stratégique
  const [dirTitle, setDirTitle] = useState('');
  const [dirHorizon, setDirHorizon] =
    useState<StrategicDirective['horizon']>('Court terme (30j)');
  const [dirZone, setDirZone] = useState('Dakar');
  const [dirTarget, setDirTarget] = useState('');
  const [dirOwner, setDirOwner] = useState('Amadou Bamba Sy');

  const kpis = useMemo(() => {
    const activeNonCancelled = orders.filter((o) => o.status !== 'cancelled');
    const assigned = activeNonCancelled.filter((o) => Boolean(o.assignedDriverId));
    const delivered = orders.filter((o) => o.status === 'delivered');
    const acceptanceRate =
      activeNonCancelled.length > 0
        ? Math.round((assigned.length / activeNonCancelled.length) * 100)
        : 0;
    const deliveryRate =
      activeNonCancelled.length > 0
        ? Math.round((delivered.length / activeNonCancelled.length) * 100)
        : 0;
    const avgPickupMin =
      activeNonCancelled.length > 0
        ? Math.round(
            activeNonCancelled.reduce((s, o) => s + o.pickupResponseMinutes, 0) /
              activeNonCancelled.length
          )
        : 0;
    const totalVolumeXOF = activeNonCancelled.reduce((s, o) => s + o.totalPriceXOF, 0);
    return {
      totalRides: orders.length,
      deliveredCount: delivered.length,
      acceptanceRate,
      deliveryRate,
      avgPickupMin,
      totalVolumeXOF,
    };
  }, [orders]);

  const maxWeeklyRides = useMemo(
    () => Math.max(1, ...growthSeries.map((g) => g.totalRides)),
    [growthSeries]
  );

  const topDrivers = useMemo(
    () =>
      [...drivers]
        .sort((a, b) => b.totalMissions - a.totalMissions)
        .slice(0, 5),
    [drivers]
  );

  const topClients = useMemo(
    () =>
      [...clients]
        .sort((a, b) => b.totalSpentXOF - a.totalSpentXOF)
        .slice(0, 5),
    [clients]
  );

  const handleCreateDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirTitle.trim() || !dirTarget.trim()) return;
    actions.addStrategicDirective({
      title: dirTitle.trim(),
      horizon: dirHorizon,
      targetZone: dirZone.trim(),
      kpiTarget: dirTarget.trim(),
      ownerName: dirOwner.trim(),
    });
    setDirTitle('');
    setDirTarget('');
  };

  return (
    <div className="space-y-6">
      {/* En-tête Direction & Pilotage Stratégique */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium">
            Route /direction · Pilotage exécutif, croissance réseau & tableaux de décision
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2240] mt-1">
            Direction & Pilotage Stratégique
          </h1>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {kpis.totalRides} courses suivies · {approvedDriversCount}/{driversCount} chauffeurs
            certifiés · {clientsCount} clients actifs
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('strategic_kpis')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'strategic_kpis'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-[#FF8C00]" />
            <span>KPIs & Zones</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('growth_network')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'growth_network'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-[#FF8C00]" />
            <span>Croissance & Réseau</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('decision_boards')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'decision_boards'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4 text-[#FF8C00]" />
            <span>Tableaux de Décision ({strategicDirectives.length})</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ONGLET 1 : KPIs EXÉCUTIFS & PERFORMANCE PAR ZONE                    */}
      {/* =================================================================== */}
      {activeTab === 'strategic_kpis' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Volume global de courses</span>
                <Activity className="w-4 h-4 text-[#FF8C00]" />
              </div>
              <div className="text-2xl font-extrabold text-[#0B2240] mt-2 tabular-nums">
                {kpis.totalRides}
              </div>
              <div className="text-xs text-slate-600 mt-1 tabular-nums">
                Volume brut : {formatXOF(kpis.totalVolumeXOF)}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Taux d’acceptation & livraison</span>
                <UserCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-2 tabular-nums">
                {kpis.acceptanceRate}% / {kpis.deliveryRate}%
              </div>
              <div className="text-xs text-slate-600 mt-1 tabular-nums">
                {kpis.deliveredCount} courses livrées · Cible ≥ 85%
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Temps moyen prise en charge</span>
                <Clock className="w-4 h-4 text-[#0B2240]" />
              </div>
              <div className="text-2xl font-extrabold text-[#0B2240] mt-2 tabular-nums">
                {kpis.avgPickupMin} min
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Entre commande et arrivée enlèvement
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Disponibilité réseau active</span>
                <Map className="w-4 h-4 text-[#FF8C00]" />
              </div>
              <div className="text-2xl font-extrabold text-[#0B2240] mt-2 tabular-nums">
                {onlineDriversCount} / {driversCount}
              </div>
              <div className="text-xs text-slate-600 mt-1 tabular-nums">
                {clientsCount} comptes expéditeurs actifs
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-[#0B2240] mb-4">
              Volume de Courses & Taux de Service par Zone Géographique
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px]">
                    <th className="py-2.5 pr-4">Zone / Ville</th>
                    <th className="py-2.5 pr-4">Courses</th>
                    <th className="py-2.5 pr-4">Livrées</th>
                    <th className="py-2.5 pr-4">Taux d’acceptation</th>
                    <th className="py-2.5 pr-4">Taux de livraison</th>
                    <th className="py-2.5 pr-4">Prise en charge moy.</th>
                    <th className="py-2.5 text-right">Volume Brut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {zoneMetrics.map((z) => (
                    <tr key={z.zone} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-bold text-slate-900">{z.zone}</td>
                      <td className="py-3 pr-4 font-semibold tabular-nums">{z.totalOrders}</td>
                      <td className="py-3 pr-4 text-emerald-700 font-semibold tabular-nums">
                        {z.deliveredOrders}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FF8C00]"
                              style={{ width: `${z.acceptanceRatePercent}%` }}
                            />
                          </div>
                          <span className="font-semibold tabular-nums">
                            {z.acceptanceRatePercent}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-semibold tabular-nums">
                        {z.deliveryRatePercent}%
                      </td>
                      <td className="py-3 pr-4 tabular-nums">{z.avgPickupMinutes} min</td>
                      <td className="py-3 text-right font-bold text-[#0B2240] tabular-nums">
                        {formatXOF(z.grossRevenueXOF)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 2 : ANALYSES DE CROISSANCE & PERFORMANCE RÉSEAU              */}
      {/* =================================================================== */}
      {activeTab === 'growth_network' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0B2240]">
                  Croissance Hebdomadaire (Courses lancées vs Livrées)
                </h2>
                <div className="flex items-center gap-4 text-[11px] font-semibold">
                  <span className="text-[#0B2240]">■ Total courses</span>
                  <span className="text-[#FF8C00]">■ Livrées</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-56 pt-4 border-b border-slate-100 pb-2">
                {growthSeries.map((pt) => {
                  const totalH = Math.round((pt.totalRides / maxWeeklyRides) * 100);
                  const doneH = Math.round((pt.completedRides / maxWeeklyRides) * 100);
                  return (
                    <div
                      key={pt.period}
                      className="flex flex-col items-center h-full justify-end"
                    >
                      <div className="text-[11px] font-bold text-slate-700 mb-1 tabular-nums">
                        {pt.totalRides}
                      </div>
                      <div className="w-full max-w-[36px] flex items-end gap-1 h-40">
                        <div
                          className="flex-1 rounded-t bg-[#0B2240]"
                          style={{ height: `${totalH}%` }}
                          title={`${pt.totalRides} courses`}
                        />
                        <div
                          className="flex-1 rounded-t bg-[#FF8C00]"
                          style={{ height: `${doneH}%` }}
                          title={`${pt.completedRides} livrées`}
                        />
                      </div>
                      <div className="text-[11px] font-semibold text-slate-600 mt-1.5">
                        {pt.period}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1">
                <div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    Nouveaux chauffeurs (7j)
                  </div>
                  <div className="text-xl font-extrabold text-[#0B2240] mt-0.5 tabular-nums">
                    +{growthSeries.reduce((s, p) => s + p.newDrivers, 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    Nouveaux clients (7j)
                  </div>
                  <div className="text-xl font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                    +{growthSeries.reduce((s, p) => s + p.newClients, 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    Taux de complétion (7j)
                  </div>
                  <div className="text-xl font-extrabold text-[#FF8C00] mt-0.5 tabular-nums">
                    {Math.round(
                      (growthSeries.reduce((s, p) => s + p.completedRides, 0) /
                        Math.max(
                          1,
                          growthSeries.reduce((s, p) => s + p.totalRides, 0)
                        )) *
                        100
                    )}
                    %
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Répartition du Volume par Catégorie de Véhicule
              </h2>
              <div className="space-y-3">
                {VEHICLE_CATEGORIES_LIST.map((cat) => {
                  const count = vehicleBreakdown[cat.code] || 0;
                  const pct =
                    orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                  return (
                    <div key={cat.code} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {cat.displayName}{' '}
                          <span className="text-[11px] font-mono text-slate-400">
                            ({cat.code})
                          </span>
                        </span>
                        <span className="font-bold text-[#0B2240] tabular-nums">
                          {count} courses ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#FF8C00] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Performance du réseau chauffeurs & clients */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Performance Réseau Chauffeurs (Top 5)
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="py-2 pr-3">Chauffeur</th>
                    <th className="py-2 pr-3">Véhicule</th>
                    <th className="py-2 pr-3">Acceptation</th>
                    <th className="py-2 text-right">Missions / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topDrivers.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{d.fullName}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{d.vehicleDisplayLabel}</td>
                      <td className="py-2.5 pr-3 font-semibold tabular-nums">
                        {d.acceptanceRatePercent}%
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#0B2240] tabular-nums">
                        {d.totalMissions} · {d.rating.toFixed(1)}/5
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Performance Comptes Clients (Top Expéditeurs)
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="py-2 pr-3">Client</th>
                    <th className="py-2 pr-3">Ville</th>
                    <th className="py-2 pr-3">Commandes</th>
                    <th className="py-2 text-right">Volume Dépensé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topClients.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{c.fullName}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{c.city}</td>
                      <td className="py-2.5 pr-3 font-semibold tabular-nums">
                        {c.totalOrdersCount}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#0B2240] tabular-nums">
                        {formatXOF(c.totalSpentXOF)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 3 : TABLEAUX DE BORD DE DÉCISION STRATÉGIQUE                 */}
      {/* =================================================================== */}
      {activeTab === 'decision_boards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateDirective}
            className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B2240]">
                Nouvelle orientation stratégique
              </h2>
              <Plus className="w-4 h-4 text-[#FF8C00]" />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Intitulé de la décision
                </label>
                <input
                  type="text"
                  required
                  value={dirTitle}
                  onChange={(e) => setDirTitle(e.target.value)}
                  placeholder="Ex: Ouverture corridor Saint-Louis"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Horizon</label>
                <select
                  value={dirHorizon}
                  onChange={(e) =>
                    setDirHorizon(e.target.value as StrategicDirective['horizon'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                >
                  <option value="Court terme (30j)">Court terme (30j)</option>
                  <option value="Trimestriel (T2)">Trimestriel (T2)</option>
                  <option value="Annuel 2026">Annuel 2026</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Zone cible</label>
                <input
                  type="text"
                  value={dirZone}
                  onChange={(e) => setDirZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Indicateur cible (KPI)
                </label>
                <input
                  type="text"
                  required
                  value={dirTarget}
                  onChange={(e) => setDirTarget(e.target.value)}
                  placeholder="Ex: 30 chauffeurs actifs sous 21 jours"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pilote exécutif
                </label>
                <input
                  type="text"
                  value={dirOwner}
                  onChange={(e) => setDirOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B2240] hover:bg-[#133158] text-white text-xs font-bold cursor-pointer"
            >
              Enregistrer l’orientation
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
              <Target className="w-4 h-4 text-[#FF8C00]" />
              <span>Feuille de Route Exécutive & Suivi des Objectifs</span>
            </h2>

            <div className="divide-y divide-slate-200">
              {strategicDirectives.map((dir) => (
                <div key={dir.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        <span className="font-mono text-[#0B2240] mr-1.5">{dir.id}</span>
                        {dir.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {dir.horizon} · Zone : {dir.targetZone} · Pilote : {dir.ownerName} ·{' '}
                        {dir.createdAt}
                      </div>
                      <div className="text-xs font-semibold text-[#0B2240] mt-1">
                        Cible : {dir.kpiTarget}
                      </div>
                    </div>

                    <select
                      value={dir.status}
                      onChange={(e) =>
                        actions.updateDirectiveStatus(
                          dir.id,
                          e.target.value as StrategicDirective['status'],
                          dir.progressPercent
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold bg-white ${
                        dir.status === 'achieved'
                          ? 'border-emerald-300 text-emerald-700'
                          : dir.status === 'at_risk'
                          ? 'border-amber-300 text-amber-800'
                          : 'border-slate-200 text-[#0B2240]'
                      }`}
                    >
                      <option value="on_track">En bonne voie</option>
                      <option value="at_risk">À surveiller</option>
                      <option value="achieved">Objectif atteint</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FF8C00]"
                        style={{ width: `${dir.progressPercent}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={dir.progressPercent}
                      onChange={(e) =>
                        actions.updateDirectiveStatus(
                          dir.id,
                          dir.status,
                          Number(e.target.value)
                        )
                      }
                      aria-label={`Progression ${dir.title}`}
                      className="w-24 accent-[#0B2240] cursor-pointer"
                    />
                    <span className="text-xs font-bold text-[#0B2240] tabular-nums w-10 text-right">
                      {dir.progressPercent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
