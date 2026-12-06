export type SenegalZoneKey =
  | 'dakar_plateau'
  | 'hann'
  | 'medina'
  | 'almadies'
  | 'pikine'
  | 'rufisque'
  | 'diamniadio'
  | 'thies'
  | 'touba';

export const SENEGAL_ACTIVITY_ZONES: Array<{ key: SenegalZoneKey; label: string }> = [
  { key: 'dakar_plateau', label: 'Dakar Plateau' },
  { key: 'hann', label: 'Hann' },
  { key: 'medina', label: 'Médina' },
  { key: 'almadies', label: 'Almadies' },
  { key: 'pikine', label: 'Pikine' },
  { key: 'rufisque', label: 'Rufisque' },
  { key: 'diamniadio', label: 'Diamniadio' },
  { key: 'thies', label: 'Thiès' },
  { key: 'touba', label: 'Touba' },
];

export type DocValidationMode = 'auto_approved' | 'manual_pending';

export interface BagoClientAppConfig {
  appId: 'client';
  updatedAtIso: string;
  updatedBy?: string;
  authOnboarding: {
    googleLoginEnabled: boolean;
    whatsappOtpEnabled: boolean;
    emailPasswordEnabled: boolean;
    profilePhotoOnSignupEnabled: boolean;
    cloudLinkFromProfileEnabled: boolean;
    resetClientSignupEnabled: boolean;
    permissionsScreenEnabled: boolean;
  };
  homeScreen: {
    warehouseCardEnabled: boolean;
    transportCardEnabled: boolean;
    favoritesSectionEnabled: boolean;
    myLocationButtonEnabled: boolean;
  };
  savedLocationsAndDeepLink: {
    shareFetchExactGpsEnabled: boolean;
    shareTargetSelectorAndCustomNameEnabled: boolean;
    shareWhatsappAndCopyEnabled: boolean;
    quickChipsEnabled: boolean;
    addPlaceGpsAndGooglePlacesEnabled: boolean;
    savePlaceButtonEnabled: boolean;
    savedPlaceActionsEnabled: boolean;
    whatsappDeepLinkingEnabled: boolean;
  };
  transportOrder: {
    vehicleMotoEnabled: boolean;
    vehicleTricycleEnabled: boolean;
    vehiclePickupEnabled: boolean;
    vehicleCamionnetteEnabled: boolean;
    vehicleCamionPlateauEnabled: boolean;
    vehicleGrandCamionEnabled: boolean;
    roleSelectorEnabled: boolean;
    locationGpsButtonsEnabled: boolean;
    swapOriginDestinationEnabled: boolean;
    addressAutocompleteEnabled: boolean;
    locationStepNavButtonsEnabled: boolean;
    paymentCashEnabled: boolean;
    paymentWaveEnabled: boolean;
    paymentOrangeMoneyEnabled: boolean;
    luggageLiveCameraEnabled: boolean;
    luggageGalleryImportEnabled: boolean;
    luggageReplaceDeleteEnabled: boolean;
    contactsManualInputEnabled: boolean;
    contactsNativePickerEnabled: boolean;
    launchSearchButtonEnabled: boolean;
  };
  rideTrackingAndHistory: {
    inProgressBannerAndTrackButtonEnabled: boolean;
    driverOffersAcceptButtonEnabled: boolean;
    callDriverButtonEnabled: boolean;
    rideDetailsModalEnabled: boolean;
    cancelRideModalEnabled: boolean;
    confirmReceptionAndNewShipmentEnabled: boolean;
    historyTabActionsEnabled: boolean;
  };
  warehousesListings: {
    publishListingButtonEnabled: boolean;
    tabsSearchRegionFilterEnabled: boolean;
    listingCardActionsEnabled: boolean;
    publishFormMediaAndLocationEnabled: boolean;
  };
  navigationAndGlobals: {
    hamburgerMenuButtonEnabled: boolean;
    installPwaAndIosGuideEnabled: boolean;
    notificationsSoundToggleEnabled: boolean;
    permissionsAndPolicyButtonEnabled: boolean;
    splashScreenAndOfflineIndicatorEnabled: boolean;
  };
}

export interface BagoProAppConfig {
  appId: 'bagoPro';
  updatedAtIso: string;
  updatedBy?: string;
  driverAuth: {
    googleLoginEnabled: boolean;
    emailPasswordAndSignupEnabled: boolean;
    quickPhoneLoginEnabled: boolean;
    directDemoProfileSelectEnabled: boolean;
    demoModeAndDriverSignupButtonsEnabled: boolean;
    quickSwitchAndSignOutEnabled: boolean;
  };
  registrationAndDocs: {
    startupPermissionsModalEnabled: boolean;
    policyAcceptanceCheckboxEnabled: boolean;
    liveSelfieRequiredEnabled: boolean;
    docValidationMode: DocValidationMode;
    vehicleSignupMotoEnabled: boolean;
    vehicleSignupTricycleEnabled: boolean;
    vehicleSignupPickupEnabled: boolean;
    vehicleSignupCamionnetteEnabled: boolean;
    vehicleSignupCamionPlateauEnabled: boolean;
    vehicleSignupGrandCamionEnabled: boolean;
    requireDualCniForMotoTricycle: boolean;
    exemptLicenseForMotoTricycle: boolean;
    activeZones: Record<SenegalZoneKey, boolean>;
  };
  statusDispatchAndRadius: {
    onlineOfflineSwitchEnabled: boolean;
    rideSimulationTestModeEnabled: boolean;
    filterOrdersByVehicleCategory: boolean;
    geoRadiusFilterEnabled: boolean;
    maxSearchRadiusKm: number;
    autoRingtoneAndMuteEnabled: boolean;
  };
  missionAndNegotiation: {
    rejectIgnoreButtonEnabled: boolean;
    instantAcceptClientPriceEnabled: boolean;
    priceNegotiationBlockEnabled: boolean;
    directCallButtonsEnabled: boolean;
    stepByStepProgressButtonsEnabled: boolean;
    cancelMissionWithRefundEnabled: boolean;
  };
  mapsAndNavigation: {
    interactiveMapAndRouteEnabled: boolean;
    turnByTurnBannerAndListEnabled: boolean;
    gpsVoiceSynthesisEnabled: boolean;
    fullscreenCameraRecenterEnabled: boolean;
  };
  walletCommissionAndCashout: {
    blockInsufficientCreditEnabled: boolean;
    commissionBlockPercent: number;
    rechargeWalletModuleEnabled: boolean;
    cashoutModuleEnabled: boolean;
    minCashoutAmountXOF: number;
    kpiCardsDisplayEnabled: boolean;
    transactionsHistoryButtonEnabled: boolean;
  };
  interfaceAndNav: {
    bottomNavFourTabsEnabled: boolean;
    languageSelectorFrWolofEnabled: boolean;
    whiteSplashAndRealtimeSyncEnabled: boolean;
  };
}

export const DEFAULT_BAGO_CLIENT_CONFIG: BagoClientAppConfig = {
  appId: 'client',
  updatedAtIso: '2026-12-06T12:00:00.000Z',
  updatedBy: 'Super-Administrateur BAGO',
  authOnboarding: {
    googleLoginEnabled: true,
    whatsappOtpEnabled: true,
    emailPasswordEnabled: true,
    profilePhotoOnSignupEnabled: true,
    cloudLinkFromProfileEnabled: true,
    resetClientSignupEnabled: true,
    permissionsScreenEnabled: true,
  },
  homeScreen: {
    warehouseCardEnabled: true,
    transportCardEnabled: true,
    favoritesSectionEnabled: true,
    myLocationButtonEnabled: true,
  },
  savedLocationsAndDeepLink: {
    shareFetchExactGpsEnabled: true,
    shareTargetSelectorAndCustomNameEnabled: true,
    shareWhatsappAndCopyEnabled: true,
    quickChipsEnabled: true,
    addPlaceGpsAndGooglePlacesEnabled: true,
    savePlaceButtonEnabled: true,
    savedPlaceActionsEnabled: true,
    whatsappDeepLinkingEnabled: true,
  },
  transportOrder: {
    vehicleMotoEnabled: true,
    vehicleTricycleEnabled: true,
    vehiclePickupEnabled: true,
    vehicleCamionnetteEnabled: true,
    vehicleCamionPlateauEnabled: true,
    vehicleGrandCamionEnabled: true,
    roleSelectorEnabled: true,
    locationGpsButtonsEnabled: true,
    swapOriginDestinationEnabled: true,
    addressAutocompleteEnabled: true,
    locationStepNavButtonsEnabled: true,
    paymentCashEnabled: true,
    paymentWaveEnabled: true,
    paymentOrangeMoneyEnabled: true,
    luggageLiveCameraEnabled: true,
    luggageGalleryImportEnabled: true,
    luggageReplaceDeleteEnabled: true,
    contactsManualInputEnabled: true,
    contactsNativePickerEnabled: true,
    launchSearchButtonEnabled: true,
  },
  rideTrackingAndHistory: {
    inProgressBannerAndTrackButtonEnabled: true,
    driverOffersAcceptButtonEnabled: true,
    callDriverButtonEnabled: true,
    rideDetailsModalEnabled: true,
    cancelRideModalEnabled: true,
    confirmReceptionAndNewShipmentEnabled: true,
    historyTabActionsEnabled: true,
  },
  warehousesListings: {
    publishListingButtonEnabled: true,
    tabsSearchRegionFilterEnabled: true,
    listingCardActionsEnabled: true,
    publishFormMediaAndLocationEnabled: true,
  },
  navigationAndGlobals: {
    hamburgerMenuButtonEnabled: true,
    installPwaAndIosGuideEnabled: true,
    notificationsSoundToggleEnabled: true,
    permissionsAndPolicyButtonEnabled: true,
    splashScreenAndOfflineIndicatorEnabled: true,
  },
};

export const DEFAULT_BAGO_PRO_CONFIG: BagoProAppConfig = {
  appId: 'bagoPro',
  updatedAtIso: '2026-12-06T12:00:00.000Z',
  updatedBy: 'Super-Administrateur BAGO',
  driverAuth: {
    googleLoginEnabled: true,
    emailPasswordAndSignupEnabled: true,
    quickPhoneLoginEnabled: true,
    directDemoProfileSelectEnabled: true,
    demoModeAndDriverSignupButtonsEnabled: true,
    quickSwitchAndSignOutEnabled: true,
  },
  registrationAndDocs: {
    startupPermissionsModalEnabled: true,
    policyAcceptanceCheckboxEnabled: true,
    liveSelfieRequiredEnabled: true,
    docValidationMode: 'manual_pending',
    vehicleSignupMotoEnabled: true,
    vehicleSignupTricycleEnabled: true,
    vehicleSignupPickupEnabled: true,
    vehicleSignupCamionnetteEnabled: true,
    vehicleSignupCamionPlateauEnabled: true,
    vehicleSignupGrandCamionEnabled: true,
    requireDualCniForMotoTricycle: true,
    exemptLicenseForMotoTricycle: true,
    activeZones: {
      dakar_plateau: true,
      hann: true,
      medina: true,
      almadies: true,
      pikine: true,
      rufisque: true,
      diamniadio: true,
      thies: true,
      touba: true,
    },
  },
  statusDispatchAndRadius: {
    onlineOfflineSwitchEnabled: true,
    rideSimulationTestModeEnabled: true,
    filterOrdersByVehicleCategory: true,
    geoRadiusFilterEnabled: true,
    maxSearchRadiusKm: 25,
    autoRingtoneAndMuteEnabled: true,
  },
  missionAndNegotiation: {
    rejectIgnoreButtonEnabled: true,
    instantAcceptClientPriceEnabled: true,
    priceNegotiationBlockEnabled: true,
    directCallButtonsEnabled: true,
    stepByStepProgressButtonsEnabled: true,
    cancelMissionWithRefundEnabled: true,
  },
  mapsAndNavigation: {
    interactiveMapAndRouteEnabled: true,
    turnByTurnBannerAndListEnabled: true,
    gpsVoiceSynthesisEnabled: true,
    fullscreenCameraRecenterEnabled: true,
  },
  walletCommissionAndCashout: {
    blockInsufficientCreditEnabled: true,
    commissionBlockPercent: 15,
    rechargeWalletModuleEnabled: true,
    cashoutModuleEnabled: true,
    minCashoutAmountXOF: 5000,
    kpiCardsDisplayEnabled: true,
    transactionsHistoryButtonEnabled: true,
  },
  interfaceAndNav: {
    bottomNavFourTabsEnabled: true,
    languageSelectorFrWolofEnabled: true,
    whiteSplashAndRealtimeSyncEnabled: true,
  },
};
