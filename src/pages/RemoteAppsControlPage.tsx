import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Database,
  FileCheck2,
  Handshake,
  Home,
  KeyRound,
  LayoutGrid,
  MapPin,
  Menu,
  Navigation,
  Radio,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Truck,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import {
  BagoClientAppConfig,
  BagoProAppConfig,
  DocValidationMode,
  SENEGAL_ACTIVITY_ZONES,
  SenegalZoneKey,
} from '../types/appConfig';
import { useRemoteAppControl } from '../context/RemoteAppControlContext';
import { useFirebaseAuth } from '../context/ManagementEcosystemContext';
import { ControlSwitchRow } from '../components/ControlSwitchRow';

const BAGO_CLIENT_LOGO = '/assets/aistudio/Logo_BAGO_bleu_marine_et_orange_107d3c61.png';
const BAGO_PRO_LOGO = '/assets/aistudio/BAGO_Pro_logo_orange_et_bleu_marine_c6c216e2.png';

type ControlSpace = 'client' | 'bagoPro';
type StatusFilter = 'all' | 'enabled' | 'disabled';

type ClientSectionKey = keyof Omit<BagoClientAppConfig, 'appId' | 'updatedAtIso' | 'updatedBy'>;

interface ClientSwitchItem<S extends ClientSectionKey> {
  key: keyof BagoClientAppConfig[S];
  label: string;
  description: string;
  subsection?: string;
  keywords: string;
}

type ClientSectionDef = {
  [S in ClientSectionKey]: {
    section: S;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
    items: ClientSwitchItem<S>[];
  };
}[ClientSectionKey];

const CLIENT_SECTIONS: ClientSectionDef[] = [
  {
    section: 'authOnboarding',
    title: '1. Modes de Connexion & Onboarding Client',
    subtitle: 'Authentification Google, WhatsApp OTP, E-mail, photo de profil et autorisations',
    icon: KeyRound,
    items: [
      {
        key: 'googleLoginEnabled',
        label: 'Bouton « Continuer avec Google » (Firebase Auth)',
        description: 'Affiche la connexion rapide via compte Google sur l’écran d’accueil et d’inscription.',
        keywords: 'google firebase auth connexion onboarding',
      },
      {
        key: 'whatsappOtpEnabled',
        label: 'Connexion / Inscription WhatsApp OTP',
        description: 'Onglet WhatsApp, génération du code 4 chiffres, lien « Ouvrir WhatsApp » et bouton « Renvoyer le code OTP ».',
        keywords: 'whatsapp otp code 4 chiffres renvoyer inscription',
      },
      {
        key: 'emailPasswordEnabled',
        label: 'Connexion / Inscription E-mail & Mot de passe',
        description: 'Onglet E-mail/Passe, bascule « Créer un compte » et lien « Mot de passe oublié ? ».',
        keywords: 'email mot de passe creer compte oublie',
      },
      {
        key: 'profilePhotoOnSignupEnabled',
        label: "Photo de profil à l'inscription (Ajouter / Supprimer)",
        description: 'Permet au client d’importer ou retirer une photo de profil lors de la création du compte.',
        keywords: 'photo profil avatar ajouter supprimer inscription',
      },
      {
        key: 'cloudLinkFromProfileEnabled',
        label: 'Liaison Cloud depuis le profil (« Connecter Google / E-mail »)',
        description: 'Affiche le bouton de liaison Cloud pour synchroniser les comptes WhatsApp locaux vers Firebase.',
        keywords: 'liaison cloud profil google email whatsapp local',
      },
      {
        key: 'resetClientSignupEnabled',
        label: "Bouton « Réinitialiser l'inscription client »",
        description: 'Autorise la déconnexion complète et la réinitialisation du profil client local.',
        keywords: 'reinitialiser deconnexion inscription client',
      },
      {
        key: 'permissionsScreenEnabled',
        label: "Écran d'autorisations (GPS, Micro, Notifications & Politique)",
        description: 'Interrupteurs Géolocalisation, Microphone, Notifications et validation de la Politique de confidentialité.',
        keywords: 'autorisations permissions geolocalisation micro notifications politique confidentialite',
      },
    ] as ClientSwitchItem<'authOnboarding'>[],
  },
  {
    section: 'homeScreen',
    title: "2. Écran d'Accueil Client",
    subtitle: 'Cartes services principales, favoris rapides et accès position GPS',
    icon: Home,
    items: [
      {
        key: 'warehouseCardEnabled',
        label: 'Carte « Dépôt & Hangar »',
        description: 'Affiche l’accès direct au catalogue des dépôts/hangars et à la publication d’annonces.',
        keywords: 'depot hangar catalogue publication accueil',
      },
      {
        key: 'transportCardEnabled',
        label: 'Carte « Transport & Livraison »',
        description: 'Affiche l’entrée principale vers la commande de transport et livraison.',
        keywords: 'transport livraison commande accueil',
      },
      {
        key: 'favoritesSectionEnabled',
        label: 'Section « Trajets fréquents / Favoris »',
        description: 'Bouton Étoile Favori et bouton « Relancer en 1 clic » depuis l’écran d’accueil.',
        keywords: 'trajets frequents favoris etoile relancer 1 clic',
      },
      {
        key: 'myLocationButtonEnabled',
        label: 'Bouton « Ma Position & Lieux Enregistrés »',
        description: 'Raccourci d’accès vers la gestion de la position GPS et du carnet d’adresses client.',
        keywords: 'ma position lieux enregistres accueil',
      },
    ] as ClientSwitchItem<'homeScreen'>[],
  },
  {
    section: 'savedLocationsAndDeepLink',
    title: '3. Ma Position, Lieux Enregistrés & Deep Linking WhatsApp',
    subtitle: 'Partage GPS, ajout rapide de repères, actions sur favoris et liens bago://location',
    icon: MapPin,
    items: [
      {
        key: 'shareFetchExactGpsEnabled',
        subsection: 'Partager ma position',
        label: 'Bouton « Récupérer / Actualiser ma position GPS exacte »',
        description: 'Permet de capter ou rafraîchir les coordonnées GPS précises de l’appareil.',
        keywords: 'gps exact actualiser partager position',
      },
      {
        key: 'shareTargetSelectorAndCustomNameEnabled',
        subsection: 'Partager ma position',
        label: 'Sélecteur de cible (Arrivée / Départ) + Champ nom personnalisé',
        description: 'Choix de l’usage du lien (départ ou arrivée) et saisie d’un intitulé personnalisé.',
        keywords: 'cible arrivee depart nom personnalise partager',
      },
      {
        key: 'shareWhatsappAndCopyEnabled',
        subsection: 'Partager ma position',
        label: 'Boutons « Partager sur WhatsApp » et « Copier le lien »',
        description: 'Génère et partage le lien de localisation vers WhatsApp ou le presse-papiers.',
        keywords: 'partager whatsapp copier lien position',
      },
      {
        key: 'quickChipsEnabled',
        subsection: 'Ajouter un lieu',
        label: 'Puces rapides (Dalifort, Colobane, Maison, Atelier, Entrepôt, Bureau)',
        description: 'Affiche les suggestions pré-remplies : Dépôt Dalifort, Boutique Colobane, Maison, Atelier, Entrepôt, Bureau.',
        keywords: 'puces rapides dalifort colobane maison atelier entrepot bureau',
      },
      {
        key: 'addPlaceGpsAndGooglePlacesEnabled',
        subsection: 'Ajouter un lieu',
        label: 'Bouton « Ma position GPS exacte » + Autocomplétion Google Places',
        description: 'Active la géolocalisation directe et la saisie assistée Google Places lors de l’ajout.',
        keywords: 'google places autocompletion gps exact ajouter lieu',
      },
      {
        key: 'savePlaceButtonEnabled',
        subsection: 'Ajouter un lieu',
        label: 'Bouton « Enregistrer ce lieu »',
        description: 'Permet la sauvegarde finale du repère dans la liste des lieux enregistrés.',
        keywords: 'enregistrer lieu favoris sauvegarder',
      },
      {
        key: 'savedPlaceActionsEnabled',
        subsection: 'Actions sur lieux enregistrés',
        label: 'Boutons « Commander (Départ/Arrivée) », « WhatsApp », « Copier », « Supprimer »',
        description: 'Contrôle l’ensemble des boutons d’action rapide sur chaque lieu enregistré.',
        keywords: 'commander depart arrivee whatsapp copier supprimer lieu',
      },
      {
        key: 'whatsappDeepLinkingEnabled',
        subsection: 'Deep Linking WhatsApp',
        label: 'Détection automatique (?bago_loc=1 / bago://location) & pré-remplissage',
        description: 'Détecte les liens entrants, redirige vers les 6 véhicules et pré-remplit l’étape Localisation.',
        keywords: 'deep linking whatsapp bago_loc bago location redirection pre-remplissage',
      },
    ] as ClientSwitchItem<'savedLocationsAndDeepLink'>[],
  },
  {
    section: 'transportOrder',
    title: '4. Commande Transport & Sélection des Véhicules',
    subtitle: '6 catégories de véhicules, localisation carte, paiements Wave/OM/Cash, photos & contacts',
    icon: Truck,
    items: [
      {
        key: 'vehicleMotoEnabled',
        subsection: 'Véhicule 1/6',
        label: 'Moto (2 Roues) [moto]',
        description: 'Active la catégorie Moto (2 Roues) dans le sélecteur client.',
        keywords: 'moto 2 roues vehicule transport',
      },
      {
        key: 'vehicleTricycleEnabled',
        subsection: 'Véhicule 2/6',
        label: 'Tricycle Cargo [tricycle]',
        description: 'Active la catégorie Tricycle Cargo dans le sélecteur client.',
        keywords: 'tricycle cargo vehicule transport',
      },
      {
        key: 'vehiclePickupEnabled',
        subsection: 'Véhicule 3/6',
        label: 'Petit Fourgon [pickup]',
        description: 'Active la catégorie Petit Fourgon dans le sélecteur client.',
        keywords: 'petit fourgon pickup vehicule transport',
      },
      {
        key: 'vehicleCamionnetteEnabled',
        subsection: 'Véhicule 4/6',
        label: 'Grand Utilitaire [camionnette]',
        description: 'Active la catégorie Grand Utilitaire dans le sélecteur client.',
        keywords: 'grand utilitaire camionnette vehicule transport',
      },
      {
        key: 'vehicleCamionPlateauEnabled',
        subsection: 'Véhicule 5/6',
        label: 'Camion Plateau [camion_plateau]',
        description: 'Active la catégorie Camion Plateau dans le sélecteur client.',
        keywords: 'camion plateau vehicule transport',
      },
      {
        key: 'vehicleGrandCamionEnabled',
        subsection: 'Véhicule 6/6',
        label: 'Grand Camion [grand_camion]',
        description: 'Active la catégorie Grand Camion dans le sélecteur client.',
        keywords: 'grand camion poids lourd vehicule transport',
      },
      {
        key: 'roleSelectorEnabled',
        subsection: 'Étape Localisation & Carte',
        label: 'Sélecteur de rôle (« Expéditeur » / « Destinataire »)',
        description: 'Permet au client d’indiquer « Je suis l’Expéditeur » ou « Je suis le Destinataire ».',
        keywords: 'role expediteur destinataire localisation',
      },
      {
        key: 'locationGpsButtonsEnabled',
        subsection: 'Étape Localisation & Carte',
        label: 'Boutons GPS (Départ, Arrivée & ligne « Ma position actuelle »)',
        description: 'Active le positionnement GPS instantané dans les champs départ et arrivée.',
        keywords: 'gps depart arrivee ma position actuelle',
      },
      {
        key: 'swapOriginDestinationEnabled',
        subsection: 'Étape Localisation & Carte',
        label: 'Bouton « Inverser départ / arrivée »',
        description: 'Permet de permuter en un clic les adresses de départ et d’arrivée.',
        keywords: 'inverser depart arrivee swap',
      },
      {
        key: 'addressAutocompleteEnabled',
        subsection: 'Étape Localisation & Carte',
        label: 'Autocomplétion (Google Places + Lieux enregistrés + Repères Sénégal)',
        description: 'Affiche les suggestions Google Places, favoris prioritaires et repères locaux Sénégal.',
        keywords: 'autocompletion google places lieux repere senegal',
      },
      {
        key: 'locationStepNavButtonsEnabled',
        subsection: 'Étape Localisation & Carte',
        label: 'Boutons de navigation (« ← Véhicule » et « Voir les tarifs »)',
        description: 'Contrôle les boutons d’étape retour véhicule et passage au calcul tarifaire.',
        keywords: 'navigation retour vehicule voir tarifs',
      },
      {
        key: 'paymentCashEnabled',
        subsection: 'Étape Tarifs & Paiement',
        label: 'Paiement Espèces (À la livraison)',
        description: 'Autorise le règlement en liquide à l’enlèvement ou à la livraison.',
        keywords: 'paiement especes cash livraison tarif',
      },
      {
        key: 'paymentWaveEnabled',
        subsection: 'Étape Tarifs & Paiement',
        label: "Paiement via l'application - Wave",
        description: 'Active le paiement Wave avec ouverture de l’app native et repli web/store.',
        keywords: 'paiement wave native app store tarif',
      },
      {
        key: 'paymentOrangeMoneyEnabled',
        subsection: 'Étape Tarifs & Paiement',
        label: "Paiement via l'application - Orange Money (Max it)",
        description: 'Active le paiement Orange Money avec ouverture de l’app native Max it et repli web/store.',
        keywords: 'paiement orange money max it maxit tarif',
      },
      {
        key: 'luggageLiveCameraEnabled',
        subsection: 'Étape Photos des Bagages',
        label: 'Caméra en direct (LiveCameraCapture avec filigrane BAGO, max 4)',
        description: 'Autorise la prise de vue directe des colis/bagages avec filigrane BAGO (4 photos max).',
        keywords: 'camera direct live filigrane bago bagages photos',
      },
      {
        key: 'luggageGalleryImportEnabled',
        subsection: 'Étape Photos des Bagages',
        label: 'Bouton Galerie (importation de photos)',
        description: 'Permet de sélectionner des photos existantes depuis la galerie du téléphone.',
        keywords: 'galerie importation photos bagages',
      },
      {
        key: 'luggageReplaceDeleteEnabled',
        subsection: 'Étape Photos des Bagages',
        label: 'Boutons Remplacer / Supprimer photo',
        description: 'Affiche les actions de remplacement et suppression sur chaque photo de colis ajoutée.',
        keywords: 'remplacer supprimer photo bagages',
      },
      {
        key: 'contactsManualInputEnabled',
        subsection: 'Étape Contacts',
        label: 'Saisie manuelle (Numéro expéditeur & destinataire)',
        description: 'Autorise la saisie clavier des numéros de téléphone expéditeur et destinataire.',
        keywords: 'contacts saisie manuelle numero expediteur destinataire',
      },
      {
        key: 'contactsNativePickerEnabled',
        subsection: 'Étape Contacts',
        label: 'Bouton Répertoire natif du téléphone (pickDeviceContact)',
        description: 'Active l’importation directe d’un contact depuis le répertoire du smartphone.',
        keywords: 'repertoire natif contact telephone pickDeviceContact',
      },
      {
        key: 'launchSearchButtonEnabled',
        subsection: 'Étape Contacts',
        label: 'Bouton « Lancer la recherche »',
        description: 'Active l’envoi de la demande de course vers le réseau Bago Pro.',
        keywords: 'lancer recherche commande validation',
      },
    ] as ClientSwitchItem<'transportOrder'>[],
  },
  {
    section: 'rideTrackingAndHistory',
    title: '5. Suivi de Course & Historique Client',
    subtitle: 'Offres chauffeurs, appel natif, détails, annulation et confirmation de réception',
    icon: Navigation,
    items: [
      {
        key: 'inProgressBannerAndTrackButtonEnabled',
        label: 'Bannière / bouton « En cours... » et bouton « Suivre »',
        description: 'Affiche le suivi en temps réel de la course active et le raccourci « Suivre ».',
        keywords: 'en cours banniere suivre temps reel',
      },
      {
        key: 'driverOffersAcceptButtonEnabled',
        label: 'Propositions des chauffeurs (Bouton « Accepter » sur chaque offre)',
        description: 'Permet au client d’accepter une offre ou contre-offre tarifaire de chauffeur.',
        keywords: 'propositions chauffeurs accepter offre tarif',
      },
      {
        key: 'callDriverButtonEnabled',
        label: 'Bouton « Appeler » (appel téléphonique natif)',
        description: 'Active l’appel téléphonique direct vers le chauffeur assigné.',
        keywords: 'appeler telephone natif chauffeur',
      },
      {
        key: 'rideDetailsModalEnabled',
        label: 'Bouton « Détails » (modale récapitulative)',
        description: 'Ouvre la modale récapitulative complète du trajet, véhicule et tarification.',
        keywords: 'details modale recapitulative course',
      },
      {
        key: 'cancelRideModalEnabled',
        label: 'Bouton « Annuler » (modale motifs + confirmation)',
        description: 'Autorise le client à annuler la commande via la modale de sélection de motif.',
        keywords: 'annuler modale motifs confirmation course',
      },
      {
        key: 'confirmReceptionAndNewShipmentEnabled',
        label: 'Boutons « Terminé • Confirmer la réception » et « Nouvelle expédition »',
        description: 'Permet la validation finale de livraison par le client et le redémarrage d’une course.',
        keywords: 'termine confirmer reception nouvelle expedition',
      },
      {
        key: 'historyTabActionsEnabled',
        label: 'Onglet Historique (« + Nouvelle course » & « Relancer ce trajet »)',
        description: 'Active l’onglet Historique et ses deux boutons d’action rapide.',
        keywords: 'historique nouvelle course relancer trajet',
      },
    ] as ClientSwitchItem<'rideTrackingAndHistory'>[],
  },
  {
    section: 'warehousesListings',
    title: '6. Dépôts & Hangars (Annonces Client)',
    subtitle: 'Catalogue des entrepôts, filtres régionaux, publication média & vocal',
    icon: Warehouse,
    items: [
      {
        key: 'publishListingButtonEnabled',
        label: 'Bouton « Publier » une annonce',
        description: 'Affiche le bouton permettant aux clients/propriétaires de publier un dépôt ou hangar.',
        keywords: 'publier annonce depot hangar',
      },
      {
        key: 'tabsSearchRegionFilterEnabled',
        label: 'Onglets « Tous » / « Mes annonces », Recherche & Filtre Régions',
        description: 'Active la navigation par onglets, la barre de recherche et le filtre des régions du Sénégal.',
        keywords: 'tous mes annonces recherche filtre regions',
      },
      {
        key: 'listingCardActionsEnabled',
        label: 'Actions annonces (Appeler, WhatsApp photo, Vocal, Lightbox, Modifier/Supprimer)',
        description: 'Contrôle les actions sur les cartes : Appeler, WhatsApp avec photo filigranée, Écouter description vocale, Lightbox, Modifier/Supprimer.',
        keywords: 'appeler whatsapp photo filigranee ecouter vocal lightbox modifier supprimer',
      },
      {
        key: 'publishFormMediaAndLocationEnabled',
        label: 'Options publication (Photos max 4, Vocal micro, Sélecteur géo Sénégal)',
        description: 'Active photos caméra/galerie (max 4), enregistrement vocal micro et sélecteur géographique Sénégal dans le formulaire.',
        keywords: 'publication photos micro enregistrement vocal selecteur geographique senegal',
      },
    ] as ClientSwitchItem<'warehousesListings'>[],
  },
  {
    section: 'navigationAndGlobals',
    title: '7. Menu Latéral & Composants Globaux Client',
    subtitle: 'Navigation globale, installation PWA, alertes sonores et démarrage',
    icon: Menu,
    items: [
      {
        key: 'hamburgerMenuButtonEnabled',
        label: 'Bouton Menu Hamburger',
        description: 'Affiche le tiroir de navigation latéral dans Bago Client.',
        keywords: 'menu hamburger tiroir navigation',
      },
      {
        key: 'installPwaAndIosGuideEnabled',
        label: "Option « Installer l'application BAGO » / Guide iOS PWA",
        description: 'Affiche le bouton d’installation PWA Android/Desktop et le guide Safari iOS.',
        keywords: 'installer application pwa ios guide',
      },
      {
        key: 'notificationsSoundToggleEnabled',
        label: 'Interrupteur « Notifications & alertes » (son actif/coupé)',
        description: 'Permet au client d’activer ou couper le son des alertes et notifications.',
        keywords: 'notifications alertes son actif coupe',
      },
      {
        key: 'permissionsAndPolicyButtonEnabled',
        label: 'Bouton « Autorisations et politique »',
        description: 'Affiche le lien d’accès aux paramètres de confidentialité et permissions dans le menu.',
        keywords: 'autorisations politique confidentialite menu',
      },
      {
        key: 'splashScreenAndOfflineIndicatorEnabled',
        label: 'Écran de démarrage (Splash Screen) & Indicateur Hors-ligne',
        description: 'Active l’écran de lancement Bago Client et le bandeau d’alerte hors-ligne.',
        keywords: 'splash screen ecran demarrage indicateur hors ligne',
      },
    ] as ClientSwitchItem<'navigationAndGlobals'>[],
  },
];

type ProSectionKey = keyof Omit<BagoProAppConfig, 'appId' | 'updatedAtIso' | 'updatedBy'>;

interface ProSwitchItem<S extends ProSectionKey> {
  key: keyof BagoProAppConfig[S];
  label: string;
  description: string;
  subsection?: string;
  keywords: string;
  type?: 'switch' | 'mode_toggle' | 'zones_grid';
  numericField?: {
    fieldKey: keyof BagoProAppConfig[S];
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
  };
}

type ProSectionDef = {
  [S in ProSectionKey]: {
    section: S;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
    items: ProSwitchItem<S>[];
  };
}[ProSectionKey];

const PRO_SECTIONS: ProSectionDef[] = [
  {
    section: 'driverAuth',
    title: '1. Modes de Connexion & Authentification Chauffeur',
    subtitle: 'Google FirebaseAuthCard, E-mail, téléphone rapide, profil démo et déconnexion',
    icon: ShieldCheck,
    items: [
      {
        key: 'googleLoginEnabled',
        label: 'Connexion Google (FirebaseAuthCard)',
        description: 'Active la carte d’authentification Google sur l’écran de connexion Bago Pro.',
        keywords: 'google firebaseauthcard connexion chauffeur',
      },
      {
        key: 'emailPasswordAndSignupEnabled',
        label: 'Connexion E-mail / Mot de passe & Création de compte Firebase',
        description: 'Autorise l’authentification et la création de compte chauffeur par e-mail et mot de passe.',
        keywords: 'email mot de passe creation compte firebase',
      },
      {
        key: 'quickPhoneLoginEnabled',
        label: 'Connexion rapide par numéro de téléphone (« Se connecter »)',
        description: 'Active la connexion directe via numéro de téléphone enregistré.',
        keywords: 'telephone rapide connexion numero',
      },
      {
        key: 'directDemoProfileSelectEnabled',
        label: 'Sélection directe d’un profil chauffeur existant (comptes locaux/démo)',
        description: 'Permet de sélectionner un profil chauffeur local/démo pour accéder à l’interface.',
        keywords: 'selection profil chauffeur existant local demo',
      },
      {
        key: 'demoModeAndDriverSignupButtonsEnabled',
        label: 'Boutons « Mode Démo / Tester » et « Inscription Chauffeur / Transporteur »',
        description: 'Affiche le mode test et le bouton d’inscription transporteur.',
        keywords: 'mode demo tester inscription chauffeur transporteur',
      },
      {
        key: 'quickSwitchAndSignOutEnabled',
        label: 'Changement rapide de compte depuis le profil & Bouton « Se déconnecter »',
        description: 'Autorise la bascule de compte et la déconnexion depuis l’écran profil chauffeur.',
        keywords: 'changement rapide compte profil deconnecter',
      },
    ] as ProSwitchItem<'driverAuth'>[],
  },
  {
    section: 'registrationAndDocs',
    title: '2. Inscription Chauffeur, Documents & Validation',
    subtitle: 'Permissions, selfie, validation auto/manuelle, 6 véhicules, CNI/Permis & 9 zones Sénégal',
    icon: FileCheck2,
    items: [
      {
        key: 'startupPermissionsModalEnabled',
        label: 'Modale de permissions au démarrage (Caméra, GPS, Micro, Notifications)',
        description: 'Affiche la demande groupée des autorisations système dès l’ouverture de Bago Pro.',
        keywords: 'permissions demarrage camera gps micro notifications',
      },
      {
        key: 'policyAcceptanceCheckboxEnabled',
        label: 'Case d’acceptation de la politique et conditions chauffeur',
        description: 'Exige la validation des conditions d’utilisation transporteur avant l’inscription.',
        keywords: 'politique conditions acceptation case inscription',
      },
      {
        key: 'liveSelfieRequiredEnabled',
        label: 'Prise de selfie obligatoire en direct (SelfieCameraModal)',
        description: 'Impose un selfie vérifié par caméra frontale lors du dossier chauffeur.',
        keywords: 'selfie obligatoire camera selfiecameramodal',
      },
      {
        key: 'docValidationMode',
        type: 'mode_toggle',
        label: 'Mode de validation des documents',
        description: 'Bascule entre validation automatique instantanée ("approved") et validation manuelle ("pending") soumise à l’administrateur.',
        keywords: 'validation documents automatique approved manuelle pending administrateur',
      },
      {
        key: 'vehicleSignupMotoEnabled',
        subsection: 'Inscription véhicule 1/6',
        label: 'Inscription catégorie : Moto (2 Roues)',
        description: 'Autorise les nouveaux chauffeurs à s’inscrire avec une Moto.',
        keywords: 'moto inscription vehicule categorie',
      },
      {
        key: 'vehicleSignupTricycleEnabled',
        subsection: 'Inscription véhicule 2/6',
        label: 'Inscription catégorie : Tricycle Cargo',
        description: 'Autorise les nouveaux chauffeurs à s’inscrire avec un Tricycle.',
        keywords: 'tricycle inscription vehicule categorie',
      },
      {
        key: 'vehicleSignupPickupEnabled',
        subsection: 'Inscription véhicule 3/6',
        label: 'Inscription catégorie : Petit Fourgon',
        description: 'Autorise les nouveaux chauffeurs à s’inscrire avec un Petit Fourgon.',
        keywords: 'petit fourgon pickup inscription vehicule',
      },
      {
        key: 'vehicleSignupCamionnetteEnabled',
        subsection: 'Inscription véhicule 4/6',
        label: 'Inscription catégorie : Grand Utilitaire',
        description: 'Autorise les nouveaux chauffeurs à s’inscrire avec un Grand Utilitaire.',
        keywords: 'grand utilitaire camionnette inscription vehicule',
      },
      {
        key: 'vehicleSignupCamionPlateauEnabled',
        subsection: 'Inscription véhicule 5/6',
        label: 'Inscription catégorie : Camion Plateau',
        description: 'Autorise les nouveaux chauffeurs à s’inscrire avec un Camion Plateau.',
        keywords: 'camion plateau inscription vehicule',
      },
      {
        key: 'vehicleSignupGrandCamionEnabled',
        subsection: 'Inscription véhicule 6/6',
        label: 'Inscription catégorie : Grand Camion',
        description: 'Autorise les nouveaux transporteurs à s’inscrire avec un Grand Camion.',
        keywords: 'grand camion inscription vehicule',
      },
      {
        key: 'requireDualCniForMotoTricycle',
        subsection: 'Conformité CNI & Permis',
        label: 'Exigence CNI obligatoire (Recto + Verso + Numéro) pour Moto et Tricycle',
        description: 'Impose les deux faces de la CNI et le numéro officiel pour Moto (2 Roues) et Tricycle Cargo.',
        keywords: 'cni obligatoire recto verso numero moto tricycle',
      },
      {
        key: 'exemptLicenseForMotoTricycle',
        subsection: 'Conformité CNI & Permis',
        label: 'Dispense de permis de conduire pour Moto et Tricycle',
        description: 'Activé = Permis facultatif pour Moto/Tricycle · Désactivé = Permis obligatoire.',
        keywords: 'dispense permis conduire facultatif obligatoire moto tricycle',
      },
      {
        key: 'activeZones',
        type: 'zones_grid',
        subsection: "Zones d'activité",
        label: "Gestionnaire des 9 Zones d'activité (Communes & Villes)",
        description: 'Cochez les zones actives pour l’inscription et la réception des courses Bago Pro.',
        keywords: 'zones activite dakar plateau hann medina almadies pikine rufisque diamniadio thies touba',
      },
    ] as ProSwitchItem<'registrationAndDocs'>[],
  },
  {
    section: 'statusDispatchAndRadius',
    title: '3. Statut Chauffeur, Réception & Rayon de Recherche',
    subtitle: 'Disponibilité temps réel, mode simulation, filtre véhicule, rayon KM et sonnerie',
    icon: Radio,
    items: [
      {
        key: 'onlineOfflineSwitchEnabled',
        label: 'Interrupteur « En ligne / Hors ligne »',
        description: 'Permet au chauffeur de basculer sa disponibilité sur la carte et le dispatch.',
        keywords: 'en ligne hors ligne statut disponibilite',
      },
      {
        key: 'rideSimulationTestModeEnabled',
        label: 'Mode simulation / test de course',
        description: 'Affiche les boutons « Simuler réception course » et « Simuler commande client ».',
        keywords: 'simulation test course simuler reception commande client',
      },
      {
        key: 'filterOrdersByVehicleCategory',
        label: 'Filtrage des courses par catégorie de véhicule correspondant',
        description: 'N’affiche au chauffeur que les commandes correspondant à sa catégorie de véhicule.',
        keywords: 'filtrage courses categorie vehicule correspondant',
      },
      {
        key: 'geoRadiusFilterEnabled',
        label: 'Filtrage par rayon de recherche géographique',
        description: 'Limite les courses visibles autour de la position GPS actuelle du chauffeur.',
        keywords: 'filtrage rayon recherche geographique distance km',
        numericField: {
          fieldKey: 'maxSearchRadiusKm',
          label: 'Distance maximale autorisée',
          unit: 'km',
          min: 1,
          max: 500,
          step: 1,
        },
      },
      {
        key: 'autoRingtoneAndMuteEnabled',
        label: "Sonnerie d'alerte automatique + Bouton Muet/Son",
        description: 'Déclenche une alerte sonore à l’arrivée d’une nouvelle course avec bouton Muet/Son.',
        keywords: 'sonnerie alerte automatique muet son arrivee course',
      },
    ] as ProSwitchItem<'statusDispatchAndRadius'>[],
  },
  {
    section: 'missionAndNegotiation',
    title: '4. Prise de Course, Négociation & Déroulement de Mission',
    subtitle: 'Réponse chauffeur, négociation tarifaire, appels directs et étapes de livraison',
    icon: Handshake,
    items: [
      {
        key: 'rejectIgnoreButtonEnabled',
        label: 'Bouton « Refuser / Ignorer »',
        description: 'Permet au chauffeur de décliner une course proposée sans bloquer son statut.',
        keywords: 'refuser ignorer course prise',
      },
      {
        key: 'instantAcceptClientPriceEnabled',
        label: 'Bouton « Accepter immédiatement le tarif client »',
        description: 'Active la prise en charge immédiate au tarif affiché par le client.',
        keywords: 'accepter immediatement tarif client',
      },
      {
        key: 'priceNegotiationBlockEnabled',
        label: 'Bloc de négociation tarifaire (-5%, 0%, +5%, +10%, personnalisé)',
        description: 'Active les boutons rapides -5%, 0%, +5%, +10%, le montant personnalisé et l’acceptation de contre-offre.',
        keywords: 'negociation tarifaire contre offre pourcentage montant personnalise',
      },
      {
        key: 'directCallButtonsEnabled',
        label: "Boutons d'appels directs (Expéditeur / Destinataire)",
        description: 'Affiche « Appeler Expéditeur » et « Appeler Destinataire » pendant la mission.',
        keywords: 'appels directs appeler expediteur destinataire',
      },
      {
        key: 'stepByStepProgressButtonsEnabled',
        label: 'Progression étape par étape (Enlèvement → Charger → Transit → Destination → Terminer)',
        description: 'Boutons séquentiels : Démarrer vers l’enlèvement → Arrivé/Charger → En transit → Arrivé destination → Terminer la livraison.',
        keywords: 'progression etape enlevement charger transit destination terminer livraison',
      },
      {
        key: 'cancelMissionWithRefundEnabled',
        label: 'Bouton « Annuler la mission » (remise en recherche + remboursement commission)',
        description: 'Autorise l’annulation côté chauffeur avec remise en file et remboursement automatique de la commission.',
        keywords: 'annuler mission remise recherche remboursement commission',
      },
    ] as ProSwitchItem<'missionAndNegotiation'>[],
  },
  {
    section: 'mapsAndNavigation',
    title: '5. Carte Google Maps & Navigation GPS Chauffeur',
    subtitle: 'Carte interactive, itinéraire tour par tour, synthèse vocale et contrôles caméra',
    icon: Compass,
    items: [
      {
        key: 'interactiveMapAndRouteEnabled',
        label: "Affichage de la carte interactive Google Maps + tracé d'itinéraire",
        description: 'Affiche la carte Google Maps embarquée avec le tracé complet jusqu’à la destination.',
        keywords: 'carte google maps itineraire trace',
      },
      {
        key: 'turnByTurnBannerAndListEnabled',
        label: "Bandeau d'instructions tour par tour et liste dépliable",
        description: 'Affiche le bandeau directionnel et le détail complet des manœuvres tour par tour.',
        keywords: 'bandeau instructions tour par tour liste depliable',
      },
      {
        key: 'gpsVoiceSynthesisEnabled',
        label: 'Synthèse vocale GPS (Instructions vocales)',
        description: 'Dicte automatiquement les instructions de navigation à haute voix.',
        keywords: 'synthese vocale gps instructions vocales',
      },
      {
        key: 'fullscreenCameraRecenterEnabled',
        label: 'Bouton Plein écran, Mode caméra et Recentrer GPS',
        description: 'Affiche les boutons de contrôle visuel plein écran, angle caméra et recentrage GPS.',
        keywords: 'plein ecran mode camera recentrer gps',
      },
    ] as ProSwitchItem<'mapsAndNavigation'>[],
  },
  {
    section: 'walletCommissionAndCashout',
    title: '6. Solde, Commissions, Recharges & Retraits Chauffeur',
    subtitle: 'Seuil de blocage crédit, recharges Wave/OM, retraits minimum, KPIs & historique',
    icon: Wallet,
    items: [
      {
        key: 'blockInsufficientCreditEnabled',
        label: 'Blocage si crédit insuffisant (Seuil commission Bago Pro)',
        description: 'Empêche la prise de course si le crédit prépayé chauffeur est inférieur au seuil requis.',
        keywords: 'blocage credit insuffisant seuil commission pourcentage',
        numericField: {
          fieldKey: 'commissionBlockPercent',
          label: 'Seuil de commission Bago Pro',
          unit: '%',
          min: 0,
          max: 50,
          step: 1,
        },
      },
      {
        key: 'rechargeWalletModuleEnabled',
        label: 'Module « Recharger le solde » (Wave & Orange Money / Maxit)',
        description: 'Active les recharges pré-réglées (2 000, 5 000, 10 000, 20 000 FCFA) et montant libre via Wave et OM/Maxit.',
        keywords: 'recharger solde wave orange money maxit 2000 5000 10000 20000 montant libre',
      },
      {
        key: 'cashoutModuleEnabled',
        label: 'Module « Demander un retrait » (Wave & Orange Money / Maxit)',
        description: 'Autorise les chauffeurs à demander le versement de leurs gains vers Wave ou OM/Maxit.',
        keywords: 'demander retrait wave orange money maxit minimum fcfa',
        numericField: {
          fieldKey: 'minCashoutAmountXOF',
          label: 'Montant minimum de retrait',
          unit: 'FCFA',
          min: 500,
          max: 1000000,
          step: 500,
        },
      },
      {
        key: 'kpiCardsDisplayEnabled',
        label: 'Affichage des cartes KPI (Gains du jour, Courses, Solde net, Crédit, Retraits)',
        description: 'Affiche les indicateurs financiers et les dernières demandes de retrait sur le tableau chauffeur.',
        keywords: 'cartes kpi gains jour courses solde net credit derniers retraits',
      },
      {
        key: 'transactionsHistoryButtonEnabled',
        label: 'Bouton « Historique des transactions »',
        description: 'Permet au chauffeur de consulter le détail chronologique de ses écritures.',
        keywords: 'historique transactions financier',
      },
    ] as ProSwitchItem<'walletCommissionAndCashout'>[],
  },
  {
    section: 'interfaceAndNav',
    title: '7. Interface & Navigation Bago Pro',
    subtitle: 'Barre inférieure 4 onglets, langue Français/Wolof et synchronisation temps réel',
    icon: LayoutGrid,
    items: [
      {
        key: 'bottomNavFourTabsEnabled',
        label: 'Barre inférieure 4 onglets (Accueil, Disponible, En cours, Solde)',
        description: 'Affiche Accueil, Disponible (avec badge), En cours (avec indicateur actif) et Solde.',
        keywords: 'barre navigation inferieure 4 onglets accueil disponible en cours solde',
      },
      {
        key: 'languageSelectorFrWolofEnabled',
        label: 'Sélecteur de langue (Français / Wolof)',
        description: 'Active la bascule instantanée entre le français et le wolof dans Bago Pro.',
        keywords: 'langue francais wolof selecteur',
      },
      {
        key: 'whiteSplashAndRealtimeSyncEnabled',
        label: 'Écran de lancement blanc & Synchronisation temps réel (WebSocket / Broadcast)',
        description: 'Active le splash screen blanc Bago Pro et la synchro temps réel WebSocket / BroadcastChannel.',
        keywords: 'ecran lancement blanc splash synchronisation temps reel websocket broadcastchannel',
      },
    ] as ProSwitchItem<'interfaceAndNav'>[],
  },
];

interface RemoteAppsControlPageProps {
  onOpenFirebaseAuth?: () => void;
}

export const RemoteAppsControlPage: React.FC<RemoteAppsControlPageProps> = ({
  onOpenFirebaseAuth,
}) => {
  const { firebaseUser, isAdminVerified } = useFirebaseAuth();
  const {
    clientConfig,
    proConfig,
    clientDocExistsInFirestore,
    proDocExistsInFirestore,
    loadingFromFirestore,
    isSavingClient,
    isSavingPro,
    syncError,
    lastSavedMessage,
    updateClientField,
    updateProField,
    saveClientConfigNow,
    saveProConfigNow,
    resetClientConfigDefaults,
    resetProConfigDefaults,
    clearSyncFeedback,
  } = useRemoteAppControl();

  const [activeSpace, setActiveSpace] = useState<ControlSpace>('client');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sectionSavedFlash, setSectionSavedFlash] = useState<string | null>(null);
  const numberDebounceRef = useRef<Record<string, number>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const canPersistToCloud = Boolean(firebaseUser && isAdminVerified);

  const clientStats = useMemo(() => {
    let total = 0;
    let enabled = 0;
    for (const sec of CLIENT_SECTIONS) {
      const sectionObj = clientConfig[sec.section] as Record<string, boolean>;
      for (const item of sec.items) {
        total += 1;
        if (sectionObj[item.key as string]) enabled += 1;
      }
    }
    return { total, enabled };
  }, [clientConfig]);

  const proStats = useMemo(() => {
    let total = 0;
    let enabled = 0;
    for (const sec of PRO_SECTIONS) {
      const sectionObj = proConfig[sec.section] as Record<string, unknown>;
      for (const item of sec.items) {
        total += 1;
        if (item.type === 'mode_toggle') {
          if (sectionObj.docValidationMode === 'auto_approved') enabled += 1;
        } else if (item.type === 'zones_grid') {
          const zones = sectionObj.activeZones as Record<SenegalZoneKey, boolean>;
          if (Object.values(zones).some(Boolean)) enabled += 1;
        } else if (Boolean(sectionObj[item.key as string])) {
          enabled += 1;
        }
      }
    }
    return { total, enabled };
  }, [proConfig]);

  const flashSectionSaved = (sectionId: string) => {
    setSectionSavedFlash(sectionId);
    window.setTimeout(() => {
      setSectionSavedFlash((prev) => (prev === sectionId ? null : prev));
    }, 2500);
  };

  const handleSaveClientSection = async (sectionTitle: string, sectionId: string) => {
    const res = await saveClientConfigNow(sectionTitle);
    if (res.ok) flashSectionSaved(sectionId);
  };

  const handleSaveProSection = async (sectionTitle: string, sectionId: string) => {
    const res = await saveProConfigNow(sectionTitle);
    if (res.ok) flashSectionSaved(sectionId);
  };

  const handleDebouncedProNumber = (
    section: keyof Omit<BagoProAppConfig, 'appId' | 'updatedAtIso' | 'updatedBy'>,
    fieldKey: string,
    rawVal: number,
    min: number,
    max: number
  ) => {
    const clamped = Number.isNaN(rawVal) ? min : Math.min(max, Math.max(min, rawVal));
    void updateProField(section, { [fieldKey]: clamped } as never, false);
    const timerKey = `${section}.${fieldKey}`;
    if (numberDebounceRef.current[timerKey]) {
      window.clearTimeout(numberDebounceRef.current[timerKey]);
    }
    numberDebounceRef.current[timerKey] = window.setTimeout(() => {
      void saveProConfigNow();
    }, 1000);
  };

  const filteredClientSections = useMemo(() => {
    return CLIENT_SECTIONS.map((sec) => {
      const sectionObj = clientConfig[sec.section] as Record<string, boolean>;
      const matchingItems = sec.items.filter((item) => {
        const val = Boolean(sectionObj[item.key as string]);
        if (statusFilter === 'enabled' && !val) return false;
        if (statusFilter === 'disabled' && val) return false;
        if (normalizedQuery) {
          const haystack = `${sec.title} ${item.subsection || ''} ${item.label} ${item.description} ${item.keywords}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      });
      return { ...sec, items: matchingItems };
    }).filter((sec) => sec.items.length > 0);
  }, [clientConfig, normalizedQuery, statusFilter]);

  const filteredProSections = useMemo(() => {
    return PRO_SECTIONS.map((sec) => {
      const sectionObj = proConfig[sec.section] as Record<string, unknown>;
      const matchingItems = sec.items.filter((item) => {
        let isOn = true;
        if (item.type === 'mode_toggle') {
          isOn = sectionObj.docValidationMode === 'auto_approved';
        } else if (item.type === 'zones_grid') {
          const zones = sectionObj.activeZones as Record<SenegalZoneKey, boolean>;
          isOn = Object.values(zones).some(Boolean);
        } else {
          isOn = Boolean(sectionObj[item.key as string]);
        }

        if (statusFilter === 'enabled' && !isOn) return false;
        if (statusFilter === 'disabled' && isOn) return false;
        if (normalizedQuery) {
          const haystack = `${sec.title} ${item.subsection || ''} ${item.label} ${item.description} ${item.keywords}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      });
      return { ...sec, items: matchingItems };
    }).filter((sec) => sec.items.length > 0);
  }, [proConfig, normalizedQuery, statusFilter]);

  const activeZonesCount = useMemo(
    () =>
      Object.values(proConfig.registrationAndDocs.activeZones).filter(Boolean).length,
    [proConfig.registrationAndDocs.activeZones]
  );

  const currentDocExists =
    activeSpace === 'client' ? clientDocExistsInFirestore : proDocExistsInFirestore;
  const currentUpdatedAt =
    activeSpace === 'client' ? clientConfig.updatedAtIso : proConfig.updatedAtIso;
  const isCurrentlySaving = activeSpace === 'client' ? isSavingClient : isSavingPro;

  return (
    <div className="space-y-6">
      {/* En-tête du Super Back-Office de Contrôle */}
      <section className="bg-[#082240] text-white rounded-xl p-5 sm:p-6 border border-[#082240]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span>Route /controle-apps</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#FF8C00]">
                {activeSpace === 'client' ? '/appConfig/client' : '/appConfig/bagoPro'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                MàJ :{' '}
                {currentUpdatedAt
                  ? new Date(currentUpdatedAt).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Locale'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Super Back-Office de Contrôle Bago Client & Bago Pro
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Pilotez en temps réel chaque bouton, mode de connexion, catégorie de véhicule, zone d’activité et règle financière dans Cloud Firestore.
            </p>
          </div>

          {/* Sélecteur des 2 Grands Espaces */}
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSpace('client')}
              className={`px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 min-w-[225px] ${
                activeSpace === 'client'
                  ? 'bg-white text-[#082240] border-white'
                  : 'bg-[#0D2E54] text-white border-white/15 hover:bg-[#133A66]'
              }`}
            >
              <img
                src={BAGO_CLIENT_LOGO}
                alt="Bago Client"
                className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <div className="text-xs font-extrabold whitespace-nowrap">
                  Bago Client
                </div>
                <div
                  className={`text-[11px] tabular-nums whitespace-nowrap ${
                    activeSpace === 'client' ? 'text-slate-600' : 'text-slate-300'
                  }`}
                >
                  {clientStats.enabled} / {clientStats.total} activés
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSpace('bagoPro')}
              className={`px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 min-w-[225px] ${
                activeSpace === 'bagoPro'
                  ? 'bg-[#FF8C00] text-[#082240] border-[#FF8C00]'
                  : 'bg-[#0D2E54] text-white border-white/15 hover:bg-[#133A66]'
              }`}
            >
              <img
                src={BAGO_PRO_LOGO}
                alt="Bago Pro"
                className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <div className="text-xs font-extrabold whitespace-nowrap">
                  Bago Pro
                </div>
                <div
                  className={`text-[11px] tabular-nums whitespace-nowrap ${
                    activeSpace === 'bagoPro' ? 'text-[#082240]/85 font-semibold' : 'text-slate-300'
                  }`}
                >
                  {proStats.enabled} / {proStats.total} activés
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Bandeau d'état Firebase / Authentification */}
      {!canPersistToCloud && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-950">
            <ShieldAlert className="w-4 h-4 text-[#FF8C00] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold">Mode lecture Firestore / édition locale :</span>{' '}
              <span>
                {firebaseUser
                  ? 'Votre compte Firebase doit avoir un e-mail vérifié avec droits administrateur pour écrire sur /appConfig.'
                  : 'Connectez-vous à Firebase (bago-sn) pour publier immédiatement vos interrupteurs dans Cloud Firestore.'}
              </span>
            </div>
          </div>
          {onOpenFirebaseAuth && (
            <button
              type="button"
              onClick={onOpenFirebaseAuth}
              className="px-4 py-2 rounded-lg bg-[#082240] hover:bg-[#0E315C] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
            >
              <Database className="w-3.5 h-3.5 text-[#FF8C00]" />
              <span>Connecter Firebase</span>
            </button>
          )}
        </div>
      )}

      {syncError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-800">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="font-mono break-all">{syncError}</span>
          </div>
          <button
            type="button"
            onClick={clearSyncFeedback}
            className="p-1 rounded hover:bg-red-100 shrink-0 cursor-pointer"
            aria-label="Fermer l’erreur"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {lastSavedMessage && !syncError && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{lastSavedMessage}</span>
          </div>
          <button
            type="button"
            onClick={clearSyncFeedback}
            className="p-1 rounded hover:bg-emerald-100 shrink-0 cursor-pointer"
            aria-label="Fermer le message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Barre de recherche rapide, filtres et sauvegarde globale espace */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un interrupteur, bouton, zone ou module (ex: Wave, CNI, Moto, Rayon)..."
              className="w-full pl-9 pr-9 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#082240]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Effacer la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                statusFilter === 'all'
                  ? 'bg-white text-[#082240] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tous
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('enabled')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                statusFilter === 'enabled'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Activés
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('disabled')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                statusFilter === 'disabled'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Désactivés
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="text-xs text-slate-500 mr-1 whitespace-nowrap">
            {currentDocExists === null
              ? 'Lecture Firestore...'
              : currentDocExists
              ? 'Doc Firestore synchronisé'
              : 'Non encore publié sur Firestore'}
          </div>
          <button
            type="button"
            disabled={isCurrentlySaving}
            onClick={() =>
              activeSpace === 'client'
                ? void resetClientConfigDefaults()
                : void resetProConfigDefaults()
            }
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser par défaut</span>
          </button>

          <button
            type="button"
            disabled={isCurrentlySaving}
            onClick={() =>
              activeSpace === 'client'
                ? void saveClientConfigNow('Espace Bago Client complet')
                : void saveProConfigNow('Espace Bago Pro complet')
            }
            className="px-4 py-2 rounded-lg bg-[#082240] hover:bg-[#0D2E54] text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-[#FF8C00]" />
            <span>
              {isCurrentlySaving
                ? 'Sauvegarde...'
                : activeSpace === 'client'
                ? 'Sauvegarder Bago Client'
                : 'Sauvegarder Bago Pro'}
            </span>
          </button>
        </div>
      </div>

      {/* État de chargement initial */}
      {loadingFromFirestore && (
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-64 bg-slate-200 rounded" />
              <div className="h-3 w-96 bg-slate-100 rounded" />
              <div className="h-10 w-full bg-slate-100 rounded-lg" />
            </div>
          ))}
        </div>
      )}

      {/* =================================================================== */}
      {/* ESPACE 1 : CENTRE DE CONTRÔLE BAGO CLIENT (/appConfig/client)       */}
      {/* =================================================================== */}
      {!loadingFromFirestore && activeSpace === 'client' && (
        <div className="space-y-5">
          {filteredClientSections.map((sec) => {
            const Icon = sec.icon;
            const sectionState = clientConfig[sec.section] as Record<string, boolean>;
            const enabledInSection = sec.items.filter(
              (item) => sectionState[item.key as string]
            ).length;
            const sectionId = `client-${sec.section}`;
            const justSaved = sectionSavedFlash === sectionId;

            return (
              <section
                key={sec.section}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden"
              >
                <div className="px-5 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#082240] text-[#FF8C00] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-extrabold text-[#082240]">
                          {sec.title}
                        </h2>
                        <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                          {enabledInSection} / {sec.items.length} activés
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{sec.subtitle}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingClient}
                    onClick={() => void handleSaveClientSection(sec.title, sectionId)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                      justSaved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#FF8C00] hover:bg-[#E07B00] text-[#082240]'
                    }`}
                  >
                    {justSaved ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {justSaved ? 'Configuration sauvegardée' : 'Sauvegarder toute la configuration'}
                    </span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {sec.items.map((item) => {
                    const keyStr = item.key as string;
                    const checked = Boolean(sectionState[keyStr]);
                    return (
                      <ControlSwitchRow
                        key={keyStr}
                        id={`client-${sec.section}-${keyStr}`}
                        label={item.label}
                        description={item.description}
                        subsection={item.subsection}
                        checked={checked}
                        onToggle={(nextVal) =>
                          void updateClientField(sec.section, {
                            [keyStr]: nextVal,
                          } as never)
                        }
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}

          {filteredClientSections.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
              <Smartphone className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-[#082240]">
                Aucun contrôle Bago Client ne correspond à votre filtre
              </div>
              <p className="text-xs text-slate-600">
                Modifiez votre mot-clé de recherche ou réinitialisez les filtres pour afficher les 7 sections.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#082240] text-white text-xs font-bold cursor-pointer"
              >
                Afficher tous les contrôles Client
              </button>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* ESPACE 2 : CENTRE DE CONTRÔLE BAGO PRO (/appConfig/bagoPro)         */}
      {/* =================================================================== */}
      {!loadingFromFirestore && activeSpace === 'bagoPro' && (
        <div className="space-y-5">
          {filteredProSections.map((sec) => {
            const Icon = sec.icon;
            const sectionState = proConfig[sec.section] as Record<string, unknown>;
            const sectionId = `pro-${sec.section}`;
            const justSaved = sectionSavedFlash === sectionId;

            const enabledInSection = sec.items.filter((item) => {
              if (item.type === 'mode_toggle') {
                return sectionState.docValidationMode === 'auto_approved';
              }
              if (item.type === 'zones_grid') {
                return activeZonesCount > 0;
              }
              return Boolean(sectionState[item.key as string]);
            }).length;

            return (
              <section
                key={sec.section}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden"
              >
                <div className="px-5 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#082240] text-[#FF8C00] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-extrabold text-[#082240]">
                          {sec.title}
                        </h2>
                        <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                          {enabledInSection} / {sec.items.length} actifs
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{sec.subtitle}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingPro}
                    onClick={() => void handleSaveProSection(sec.title, sectionId)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                      justSaved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#FF8C00] hover:bg-[#E07B00] text-[#082240]'
                    }`}
                  >
                    {justSaved ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {justSaved ? 'Configuration sauvegardée' : 'Sauvegarder toute la configuration'}
                    </span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {sec.items.map((item) => {
                    const keyStr = item.key as string;

                    // 1. Sélecteur Mode de validation des documents
                    if (item.type === 'mode_toggle') {
                      const mode = proConfig.registrationAndDocs.docValidationMode;
                      const isAuto = mode === 'auto_approved';
                      return (
                        <div
                          key={keyStr}
                          className="py-4 px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs sm:text-[13px] font-bold text-[#082240]">
                                {item.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                                  isAuto
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                <span>
                                  {isAuto
                                    ? 'Validation auto ("approved")'
                                    : 'Validation manuelle ("pending")'}
                                </span>
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">{item.description}</p>
                          </div>

                          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                            {(
                              [
                                {
                                  value: 'auto_approved',
                                  label: 'Validation auto ("approved")',
                                },
                                {
                                  value: 'manual_pending',
                                  label: 'Validation manuelle ("pending")',
                                },
                              ] as Array<{ value: DocValidationMode; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  void updateProField('registrationAndDocs', {
                                    docValidationMode: opt.value,
                                  })
                                }
                                className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                  mode === opt.value
                                    ? 'bg-[#082240] text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    // 2. Gestionnaire des 9 Zones d'activité
                    if (item.type === 'zones_grid') {
                      const zones = proConfig.registrationAndDocs.activeZones;
                      const toggleAllZones = (state: boolean) => {
                        const updated = { ...zones };
                        SENEGAL_ACTIVITY_ZONES.forEach((z) => {
                          updated[z.key] = state;
                        });
                        void updateProField('registrationAndDocs', { activeZones: updated });
                      };

                      return (
                        <div key={keyStr} className="py-4 px-4 space-y-3 bg-slate-50/40">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs sm:text-[13px] font-bold text-[#082240]">
                                  {item.label}
                                </span>
                                <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                                  {activeZonesCount} / {SENEGAL_ACTIVITY_ZONES.length} actives
                                </span>
                              </div>
                              <p className="text-xs text-slate-600">{item.description}</p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleAllZones(true)}
                                className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#082240] cursor-pointer"
                              >
                                Tout activer
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAllZones(false)}
                                className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-600 cursor-pointer"
                              >
                                Tout désactiver
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {SENEGAL_ACTIVITY_ZONES.map((zone) => {
                              const isZoneActive = Boolean(zones[zone.key]);
                              return (
                                <label
                                  key={zone.key}
                                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                                    isZoneActive
                                      ? 'bg-white border-emerald-200 text-[#082240]'
                                      : 'bg-slate-100/70 border-slate-200 text-slate-500'
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={isZoneActive}
                                      onChange={(e) =>
                                        void updateProField('registrationAndDocs', {
                                          activeZones: {
                                            ...zones,
                                            [zone.key]: e.target.checked,
                                          },
                                        })
                                      }
                                      className="rounded border-slate-300 text-[#082240] focus:ring-[#FF8C00]"
                                    />
                                    <span>{zone.label}</span>
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold ${
                                      isZoneActive ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                  >
                                    {isZoneActive ? 'Activé' : 'Désactivé'}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    // 3. Interrupteurs standard + champ numérique optionnel (KM, %, FCFA)
                    const checked = Boolean(sectionState[keyStr]);
                    const numCfg = item.numericField;
                    const numValue = numCfg
                      ? Number(sectionState[numCfg.fieldKey as string] ?? numCfg.min)
                      : undefined;

                    return (
                      <ControlSwitchRow
                        key={keyStr}
                        id={`pro-${sec.section}-${keyStr}`}
                        label={item.label}
                        description={item.description}
                        subsection={item.subsection}
                        checked={checked}
                        onToggle={(nextVal) =>
                          void updateProField(sec.section, {
                            [keyStr]: nextVal,
                          } as never)
                        }
                        extraControl={
                          numCfg ? (
                            <div className="inline-flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                              <label
                                htmlFor={`num-${sec.section}-${String(numCfg.fieldKey)}`}
                                className="text-[11px] font-bold text-[#082240]"
                              >
                                {numCfg.label} :
                              </label>
                              <input
                                id={`num-${sec.section}-${String(numCfg.fieldKey)}`}
                                type="number"
                                min={numCfg.min}
                                max={numCfg.max}
                                step={numCfg.step}
                                value={numValue}
                                onChange={(e) =>
                                  handleDebouncedProNumber(
                                    sec.section,
                                    String(numCfg.fieldKey),
                                    Number(e.target.value),
                                    numCfg.min,
                                    numCfg.max
                                  )
                                }
                                onBlur={() => void saveProConfigNow(sec.title)}
                                className="w-24 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-mono font-bold text-[#082240] tabular-nums focus:outline-none focus:border-[#FF8C00]"
                              />
                              <span className="text-[11px] font-mono font-semibold text-slate-600">
                                {numCfg.unit}
                              </span>
                            </div>
                          ) : undefined
                        }
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}

          {filteredProSections.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
              <Truck className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-[#082240]">
                Aucun contrôle Bago Pro ne correspond à votre filtre
              </div>
              <p className="text-xs text-slate-600">
                Modifiez votre mot-clé de recherche ou réinitialisez les filtres pour afficher les 7 sections.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#082240] text-white text-xs font-bold cursor-pointer"
              >
                Afficher tous les contrôles Bago Pro
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
