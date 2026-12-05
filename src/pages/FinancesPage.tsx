import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  PlusCircle,
  Receipt,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useFinanceAccounting } from '../context/ManagementEcosystemContext';
import { FinancialTransaction, VehicleCode } from '../types/management';
import {
  VEHICLE_CATEGORIES_LIST,
  calculateCoursePricing,
  formatXOF,
} from '../utils/pricingEngine';

type FinanceTab = 'pricing_commissions' | 'wallets_cashouts' | 'reports_billing';

export const FinancesPage: React.FC = () => {
  const {
    pricingConfig,
    drivers,
    orders,
    transactions,
    cashoutRequests,
    invoices,
    actions,
  } = useFinanceAccounting();

  const [activeTab, setActiveTab] = useState<FinanceTab>('pricing_commissions');

  // Simulateur & Paramètre tarification
  const [simVehicle, setSimVehicle] = useState<VehicleCode>('pickup');
  const [simDistanceKm, setSimDistanceKm] = useState<number>(25);
  const [simPorters, setSimPorters] = useState<number>(1);
  const [simIncludeToll, setSimIncludeToll] = useState<boolean>(true);
  const [commissionDraft, setCommissionDraft] = useState<number>(
    pricingConfig.commissionRatePercent
  );
  const [porterFeeDraft, setPorterFeeDraft] = useState<number>(pricingConfig.porterFeeXOF);
  const [tollDraft, setTollDraft] = useState<number>(pricingConfig.longDistanceTollXOF);
  const [rulesSavedFeedback, setRulesSavedFeedback] = useState<boolean>(false);

  // Recharge crédit prépayé chauffeur
  const [topupDriverId, setTopupDriverId] = useState<string>(drivers[0]?.id || '');
  const [topupAmount, setTopupAmount] = useState<number>(25000);
  const [topupChannel, setTopupChannel] = useState<'wave' | 'orange_money' | 'cash_agency'>(
    'wave'
  );

  // Filtre transactions
  const [txFilter, setTxFilter] = useState<'all' | FinancialTransaction['type']>('all');

  const simResult = useMemo(
    () =>
      calculateCoursePricing({
        vehicleCode: simVehicle,
        distanceKm: simDistanceKm,
        commissionRatePercent: pricingConfig.commissionRatePercent,
        portersCount: simPorters,
        includeToll: simIncludeToll,
        porterFeeXOF: pricingConfig.porterFeeXOF,
        longDistanceTollXOF: pricingConfig.longDistanceTollXOF,
      }),
    [
      simVehicle,
      simDistanceKm,
      simPorters,
      simIncludeToll,
      pricingConfig.commissionRatePercent,
      pricingConfig.porterFeeXOF,
      pricingConfig.longDistanceTollXOF,
    ]
  );

  const financialSummary = useMemo(() => {
    const billableOrders = orders.filter((o) => o.status !== 'cancelled');
    const grossRevenueXOF = billableOrders.reduce((s, o) => s + o.totalPriceXOF, 0);
    const totalCommissionsXOF = billableOrders.reduce(
      (s, o) => s + o.platformCommissionXOF,
      0
    );
    const totalDriverNetXOF = billableOrders.reduce(
      (s, o) => s + o.driverNetEarningsXOF,
      0
    );
    const paidOutCashoutsXOF = cashoutRequests
      .filter((c) => c.status === 'completed')
      .reduce((s, c) => s + c.amountXOF, 0);
    return {
      grossRevenueXOF,
      totalCommissionsXOF,
      totalDriverNetXOF,
      paidOutCashoutsXOF,
    };
  }, [orders, cashoutRequests]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'all') return transactions;
    return transactions.filter((t) => t.type === txFilter);
  }, [transactions, txFilter]);

  const exportInvoicesCsv = () => {
    const header = [
      'Numero Facture',
      'Course',
      'Client',
      'Chauffeur',
      'Ville',
      'Brut FCFA',
      'Commission %',
      'Commission BAGO FCFA',
      'Net Chauffeur FCFA',
      'Statut',
    ].join(';');
    const rows = invoices.map((inv) =>
      [
        inv.invoiceNumber,
        inv.orderId,
        inv.clientName,
        inv.driverName,
        inv.zoneCity,
        inv.grossAmountXOF,
        inv.commissionRatePercent,
        inv.bagoCommissionXOF,
        inv.driverNetEarningsXOF,
        inv.status,
      ].join(';')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bago-etats-comptables-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* En-tête Finances & Comptabilité */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium">
            Route /finances · Tarification, commissions, versements Wave/OM & états comptables
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2240] mt-1">
            Finances & Comptabilité
          </h1>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            Répartition officielle : Commission BAGO{' '}
            <strong>{pricingConfig.commissionRatePercent}%</strong> · Gain net chauffeur{' '}
            <strong>{100 - pricingConfig.commissionRatePercent}%</strong> ·{' '}
            {cashoutRequests.filter((c) => c.status === 'pending').length} retrait(s) en attente
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('pricing_commissions')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'pricing_commissions'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Calculator className="w-4 h-4 text-[#FF8C00]" />
            <span>Tarifs & Commissions</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wallets_cashouts')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'wallets_cashouts'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Wallet className="w-4 h-4 text-[#FF8C00]" />
            <span>
              Soldes & Retraits (
              {cashoutRequests.filter((c) => c.status === 'pending').length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports_billing')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'reports_billing'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FF8C00]" />
            <span>Facturation & Rapports</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ONGLET 1 : RÈGLES DE TARIFICATION & COMMISSIONS BAGO                */}
      {/* =================================================================== */}
      {activeTab === 'pricing_commissions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B2240]">
              Simulateur de Tarification & Répartition Chauffeur / Plateforme
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Catégorie de véhicule
                </label>
                <select
                  value={simVehicle}
                  onChange={(e) => setSimVehicle(e.target.value as VehicleCode)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                >
                  {VEHICLE_CATEGORIES_LIST.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.displayName} ({v.baseFeeXOF} F + {v.ratePerKmXOF} F/km)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Distance (km)
                </label>
                <input
                  type="number"
                  min={1}
                  value={simDistanceKm}
                  onChange={(e) => setSimDistanceKm(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Manutentionnaires ({pricingConfig.porterFeeXOF.toLocaleString('fr-FR')} F/pers.)
                </label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={simPorters}
                  onChange={(e) => setSimPorters(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simIncludeToll}
                    onChange={(e) => setSimIncludeToll(e.target.checked)}
                  />
                  <span>Inclure péage corridor (&gt; 35 km)</span>
                </label>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0B2240] text-white space-y-3">
              <div className="text-[11px] text-slate-300 font-mono">
                {simResult.formulaSummary}
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/15 tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-300">Prix Course Client</div>
                  <div className="text-base font-extrabold text-white mt-0.5">
                    {formatXOF(simResult.grossTotalXOF)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-amber-300">
                    Commission BAGO ({simResult.commissionRatePercent}%)
                  </div>
                  <div className="text-base font-extrabold text-[#FF8C00] mt-0.5">
                    {formatXOF(simResult.bagoCommissionXOF)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-emerald-300">
                    Gain Net Chauffeur ({simResult.driverSharePercent}%)
                  </div>
                  <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                    {formatXOF(simResult.driverNetEarningsXOF)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B2240]">
              Règles de Calcul & Barème Officiel des 6 Catégories
            </h2>

            {rulesSavedFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Règles tarifaires et commission BAGO mises à jour.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Commission BAGO (%)
                </label>
                <input
                  type="number"
                  min={5}
                  max={25}
                  value={commissionDraft}
                  onChange={(e) => setCommissionDraft(Number(e.target.value) || 15)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 font-mono font-bold bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Manutention (FCFA)
                </label>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={porterFeeDraft}
                  onChange={(e) => setPorterFeeDraft(Number(e.target.value) || 2000)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 font-mono font-bold bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Péage lourd (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={tollDraft}
                  onChange={(e) => setTollDraft(Number(e.target.value) || 3000)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 font-mono font-bold bg-white tabular-nums"
                />
              </div>

              <div className="sm:col-span-3 flex items-center justify-between pt-1">
                <span className="text-[11px] font-semibold text-slate-700">
                  Part chauffeur résultante : {100 - commissionDraft}% du tarif brut
                </span>
                <button
                  type="button"
                  onClick={() => {
                    actions.updatePricingRules({
                      ...pricingConfig,
                      commissionRatePercent: commissionDraft,
                      porterFeeXOF: porterFeeDraft,
                      longDistanceTollXOF: tollDraft,
                    });
                    setRulesSavedFeedback(true);
                    window.setTimeout(() => setRulesSavedFeedback(false), 3500);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#0B2240] text-white text-xs font-bold cursor-pointer"
                >
                  Enregistrer le barème
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="py-2 pr-3">Catégorie</th>
                    <th className="py-2 pr-3">Charge max</th>
                    <th className="py-2 pr-3">Prise en charge</th>
                    <th className="py-2 text-right">Tarif / km</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {VEHICLE_CATEGORIES_LIST.map((v) => (
                    <tr key={v.code}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">
                        {v.displayName}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 tabular-nums">
                        {v.maxWeightKg.toLocaleString('fr-FR')} kg
                      </td>
                      <td className="py-2.5 pr-3 font-semibold tabular-nums">
                        {formatXOF(v.baseFeeXOF)}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#0B2240] tabular-nums">
                        {formatXOF(v.ratePerKmXOF)}/km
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
      {/* ONGLET 2 : SOLDES CHAUFFEURS & DEMANDES DE RETRAIT / VERSEMENT      */}
      {/* =================================================================== */}
      {activeTab === 'wallets_cashouts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B2240]">
              Demandes de Retrait / Versement Chauffeurs (Wave & Orange Money)
            </h2>

            <div className="divide-y divide-slate-200">
              {cashoutRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <span>{req.driverName}</span>
                      <span className="text-xs font-semibold text-[#0B2240]">
                        · {req.method === 'wave' ? 'Wave Sénégal' : 'Orange Money'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Versement vers <strong>{req.destinationPhone}</strong> · {req.requestedAt}
                    </div>
                    {req.payoutReference && (
                      <div className="text-[11px] font-mono text-emerald-700 mt-0.5">
                        Réf. versement : {req.payoutReference}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-extrabold text-[#0B2240]">
                        {formatXOF(req.amountXOF)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          req.status === 'completed'
                            ? 'text-emerald-700'
                            : req.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-[#FF8C00]'
                        }`}
                      >
                        {req.status === 'pending'
                          ? 'En attente'
                          : req.status === 'completed'
                          ? 'Versé'
                          : 'Refusé'}
                      </div>
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => actions.approveCashoutRequest(req.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Valider</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            actions.rejectCashoutRequest(req.id, 'Vérification solde requise')
                          }
                          aria-label={`Refuser retrait ${req.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-[#FF8C00]" />
                <span>Recharger un Crédit Prépayé Chauffeur</span>
              </h3>
              <select
                value={topupDriverId}
                onChange={(e) => setTopupDriverId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} (Crédit : {formatXOF(d.prepaidCreditXOF)})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(Number(e.target.value) || 0)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold tabular-nums"
                />
                <select
                  value={topupChannel}
                  onChange={(e) =>
                    setTopupChannel(
                      e.target.value as 'wave' | 'orange_money' | 'cash_agency'
                    )
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="wave">Wave Sénégal</option>
                  <option value="orange_money">Orange Money</option>
                  <option value="cash_agency">Agence BAGO</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  actions.creditDriverPrepaid(topupDriverId, topupAmount, topupChannel)
                }
                className="w-full py-2 rounded-lg bg-[#0B2240] hover:bg-[#133158] text-white text-xs font-bold cursor-pointer"
              >
                Créditer le compte chauffeur
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0B2240]">
                Soldes Électroniques Flotte
              </h3>
              <div className="divide-y divide-slate-100">
                {drivers.map((d) => (
                  <div
                    key={d.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{d.fullName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {d.vehiclePlate}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-bold text-emerald-700">
                        Gains : {formatXOF(d.walletBalanceXOF)}
                      </div>
                      <div className="text-[11px] font-semibold text-[#0B2240]">
                        Prépayé : {formatXOF(d.prepaidCreditXOF)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 3 : FACTURATION, HISTORIQUE TRANSACTIONS & ÉTATS COMPTABLES  */}
      {/* =================================================================== */}
      {activeTab === 'reports_billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">
                Chiffre d’Affaires Brut
              </div>
              <div className="text-xl font-extrabold text-[#0B2240] mt-1">
                {formatXOF(financialSummary.grossRevenueXOF)}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">
                Commissions BAGO Perçues
              </div>
              <div className="text-xl font-extrabold text-[#FF8C00] mt-1">
                {formatXOF(financialSummary.totalCommissionsXOF)}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">
                Revenus Nets Chauffeurs
              </div>
              <div className="text-xl font-extrabold text-emerald-700 mt-1">
                {formatXOF(financialSummary.totalDriverNetXOF)}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">
                Retraits Wave / OM Versés
              </div>
              <div className="text-xl font-extrabold text-[#0B2240] mt-1">
                {formatXOF(financialSummary.paidOutCashoutsXOF)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#FF8C00]" />
                  <span>Facturation & États Comptables</span>
                </h2>
                <button
                  type="button"
                  onClick={exportInvoicesCsv}
                  className="px-3.5 py-2 rounded-lg bg-[#0B2240] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF8C00]" />
                  <span>Exporter CSV</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {orders
                  .filter(
                    (o) =>
                      o.status !== 'cancelled' &&
                      !invoices.some((inv) => inv.orderId === o.id)
                  )
                  .map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => actions.generateOrderInvoice(ord.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-slate-800 hover:bg-amber-100 cursor-pointer"
                    >
                      + Facturer {ord.id} ({formatXOF(ord.totalPriceXOF)})
                    </button>
                  ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                      <th className="py-2 pr-3">Facture</th>
                      <th className="py-2 pr-3">Course</th>
                      <th className="py-2 pr-3">Brut</th>
                      <th className="py-2 pr-3">Comm. BAGO</th>
                      <th className="py-2 text-right">Net Chauffeur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-2.5 pr-3">
                          {inv.orderId} · {inv.zoneCity}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {formatXOF(inv.grossAmountXOF)}
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-[#FF8C00]">
                          {formatXOF(inv.bagoCommissionXOF)} ({inv.commissionRatePercent}%)
                        </td>
                        <td className="py-2.5 text-right font-bold text-emerald-700">
                          {formatXOF(inv.driverNetEarningsXOF)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#FF8C00]" />
                  <span>Historique des Transactions</span>
                </h2>
                <select
                  value={txFilter}
                  onChange={(e) =>
                    setTxFilter(e.target.value as 'all' | FinancialTransaction['type'])
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold bg-white"
                >
                  <option value="all">Tous mouvements</option>
                  <option value="deposit">Recharges crédit</option>
                  <option value="commission_deduction">Commissions</option>
                  <option value="cashout_payout">Retraits versés</option>
                </select>
              </div>

              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
                {filteredTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{tx.driverName}</div>
                      <div className="text-[11px] text-slate-500">
                        {tx.type} · {tx.channel} ·{' '}
                        <span className="font-mono">{tx.referenceNumber}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">{tx.timestamp}</div>
                    </div>
                    <div className="text-right font-bold text-[#0B2240] tabular-nums">
                      {tx.type === 'deposit' ? '+' : '-'}
                      {formatXOF(tx.amountXOF)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
