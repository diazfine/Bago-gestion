import { ManagedDriver, VehicleCategorySpec, VehicleCode } from '../types/management';

export const VEHICLE_CATALOG: Record<VehicleCode, VehicleCategorySpec> = {
  moto: {
    code: 'moto',
    displayName: 'Moto (2 Roues)',
    legacyLabel: 'Moto Express (< 30 kg)',
    maxWeightKg: 30,
    maxVolumeM3: 0.15,
    baseFeeXOF: 500,
    ratePerKmXOF: 200,
    description: 'Petits colis, plis urgents et livraisons rapides intra-urbaines.',
    requiresDualCniPhotos: true,
  },
  tricycle: {
    code: 'tricycle',
    displayName: 'Tricycle Cargo',
    legacyLabel: 'Triporteur / Tricycle (< 300 kg)',
    maxWeightKg: 300,
    maxVolumeM3: 1.5,
    baseFeeXOF: 1500,
    ratePerKmXOF: 350,
    description: 'Cartons, courses de marché et petits équipements urbains.',
    requiresDualCniPhotos: true,
  },
  pickup: {
    code: 'pickup',
    displayName: 'Petit Fourgon',
    legacyLabel: 'Pick-up / Petit Fourgon (< 1000 kg)',
    maxWeightKg: 1000,
    maxVolumeM3: 4.5,
    baseFeeXOF: 2500,
    ratePerKmXOF: 500,
    description: 'Petit Fourgon pour denrées, quincaillerie et déménagements légers.',
    requiresDualCniPhotos: true,
  },
  camionnette: {
    code: 'camionnette',
    displayName: 'Camionnette 3.5T',
    legacyLabel: 'Fourgon / Camionnette 3.5T',
    maxWeightKg: 3500,
    maxVolumeM3: 14,
    baseFeeXOF: 4000,
    ratePerKmXOF: 750,
    description: 'Meubles, palettes commerciales et déménagements complets.',
    requiresDualCniPhotos: true,
  },
  camion_plateau: {
    code: 'camion_plateau',
    displayName: 'Camion Plateau 10T',
    legacyLabel: 'Camion Plateau 10 Tonnes',
    maxWeightKg: 10000,
    maxVolumeM3: 28,
    baseFeeXOF: 7500,
    ratePerKmXOF: 1000,
    description: 'Matériaux BTP, fers à béton et lots inter-régionaux.',
    requiresDualCniPhotos: true,
  },
  grand_camion: {
    code: 'grand_camion',
    displayName: 'Grand Camion 25T',
    legacyLabel: 'Grand Camion 25 Tonnes',
    maxWeightKg: 25000,
    maxVolumeM3: 55,
    baseFeeXOF: 12000,
    ratePerKmXOF: 1500,
    description: 'Fret lourd national, conteneurs et palettes industrielles.',
    requiresDualCniPhotos: true,
  },
};

export const VEHICLE_CATEGORIES_LIST: VehicleCategorySpec[] = [
  VEHICLE_CATALOG.moto,
  VEHICLE_CATALOG.tricycle,
  VEHICLE_CATALOG.pickup,
  VEHICLE_CATALOG.camionnette,
  VEHICLE_CATALOG.camion_plateau,
  VEHICLE_CATALOG.grand_camion,
];

export function evaluateDriverCniCompliance(driver: ManagedDriver): {
  isTwoOrThreeWheeler: boolean;
  hasCniNumber: boolean;
  hasRectoPhoto: boolean;
  hasVersoPhoto: boolean;
  isComplete: boolean;
} {
  const isTwoOrThreeWheeler =
    driver.vehicleCode === 'moto' || driver.vehicleCode === 'tricycle';
  const hasCniNumber = driver.documents.cni.number.trim().length >= 8;
  const hasRectoPhoto = driver.documents.cni.rectoPhotoUrl.trim().length > 0;
  const hasVersoPhoto = driver.documents.cni.versoPhotoUrl.trim().length > 0;
  return {
    isTwoOrThreeWheeler,
    hasCniNumber,
    hasRectoPhoto,
    hasVersoPhoto,
    isComplete: hasCniNumber && hasRectoPhoto && hasVersoPhoto,
  };
}

export interface CoursePricingCalculation {
  vehicleCode: VehicleCode;
  vehicleLabel: string;
  baseFeeXOF: number;
  distanceKm: number;
  ratePerKmXOF: number;
  distanceCostXOF: number;
  tollFeeXOF: number;
  portersCostXOF: number;
  grossTotalXOF: number;
  commissionRatePercent: number;
  bagoCommissionXOF: number;
  driverNetEarningsXOF: number;
  driverSharePercent: number;
  formulaSummary: string;
}

export function calculateCoursePricing(params: {
  vehicleCode: VehicleCode;
  distanceKm: number;
  commissionRatePercent?: number;
  portersCount?: number;
  includeToll?: boolean;
  porterFeeXOF?: number;
  longDistanceTollXOF?: number;
}): CoursePricingCalculation {
  const spec = VEHICLE_CATALOG[params.vehicleCode] || VEHICLE_CATALOG.pickup;
  const km = Math.max(1, Math.round(params.distanceKm * 10) / 10);
  const commissionRatePercent = Math.min(30, Math.max(5, params.commissionRatePercent ?? 15));
  const driverSharePercent = 100 - commissionRatePercent;

  const distanceCostXOF = Math.round(km * spec.ratePerKmXOF);
  const porterUnit = params.porterFeeXOF ?? 2000;
  const portersCostXOF = Math.max(0, params.portersCount ?? 0) * porterUnit;
  const heavyToll = params.longDistanceTollXOF ?? 3000;
  const tollFeeXOF =
    params.includeToll === false
      ? 0
      : km > 35
      ? params.vehicleCode === 'camion_plateau' || params.vehicleCode === 'grand_camion'
        ? heavyToll
        : Math.round(heavyToll / 2)
      : 0;

  const grossTotalXOF = Math.round(spec.baseFeeXOF + distanceCostXOF + portersCostXOF + tollFeeXOF);
  const bagoCommissionXOF = Math.round((grossTotalXOF * commissionRatePercent) / 100);
  const driverNetEarningsXOF = grossTotalXOF - bagoCommissionXOF;

  return {
    vehicleCode: spec.code,
    vehicleLabel: spec.displayName,
    baseFeeXOF: spec.baseFeeXOF,
    distanceKm: km,
    ratePerKmXOF: spec.ratePerKmXOF,
    distanceCostXOF,
    tollFeeXOF,
    portersCostXOF,
    grossTotalXOF,
    commissionRatePercent,
    bagoCommissionXOF,
    driverNetEarningsXOF,
    driverSharePercent,
    formulaSummary: `${spec.baseFeeXOF.toLocaleString('fr-FR')} F base + (${km} km × ${spec.ratePerKmXOF} F) + ${portersCostXOF.toLocaleString('fr-FR')} F manut. + ${tollFeeXOF.toLocaleString('fr-FR')} F péage = ${grossTotalXOF.toLocaleString('fr-FR')} F`,
  };
}

export function formatXOF(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}
