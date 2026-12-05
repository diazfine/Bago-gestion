import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  FIREBASE_APP_CONFIG,
  FirebaseUser,
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from '../firebase';

interface FirebaseAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseUser: FirebaseUser | null;
  isAdminVerified: boolean;
  firestoreSyncActive: boolean;
  lastFirestoreError: string | null;
  onSyncSeedToFirestore: () => Promise<number>;
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return "Le fournisseur E-mail/Mot de passe n'est pas encore activé dans Firebase Console (bago-sn > Authentication > Sign-in method).";
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/popup-closed-by-user':
      return 'La fenêtre de connexion Google a été fermée avant la fin.';
    case 'auth/unauthorized-domain':
      return "Ce domaine d'aperçu doit être ajouté dans Firebase Console > Authentication > Settings > Authorized domains.";
    default:
      return error instanceof Error ? error.message : 'Erreur d’authentification Firebase.';
  }
}

export const FirebaseAuthModal: React.FC<FirebaseAuthModalProps> = ({
  isOpen,
  onClose,
  firebaseUser,
  isAdminVerified,
  firestoreSyncActive,
  lastFirestoreError,
  onSyncSeedToFirestore,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setInfoMsg('Connexion Google réussie sur bago-sn.');
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setInfoMsg('Connexion par e-mail réussie.');
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        try {
          await sendEmailVerification(cred.user);
          setInfoMsg(
            'Compte créé. Un e-mail de vérification vient d’être envoyé pour valider l’accès Firestore.'
          );
        } catch {
          setInfoMsg('Compte créé sur Firebase Auth.');
        }
      }
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setErrorMsg('Saisissez votre adresse e-mail pour recevoir le lien de réinitialisation.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(`E-mail de réinitialisation envoyé à ${email.trim()}.`);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await sendEmailVerification(firebaseUser);
      setInfoMsg(`E-mail de vérification renvoyé à ${firebaseUser.email}.`);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signOut(auth);
      setInfoMsg('Déconnexion effectuée. Le portail reste utilisable en mode local.');
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSyncSeed = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const count = await onSyncSeedToFirestore();
      setInfoMsg(`${count} documents synchronisés vers Cloud Firestore (bago-sn).`);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Échec de synchronisation vers Firestore.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="text-[11px] font-mono font-bold text-[#FF8C00]">
              Projet Firebase : {FIREBASE_APP_CONFIG.projectId}
            </div>
            <h2 className="text-base font-extrabold text-[#0B2240] mt-0.5">
              Connexion Firebase Auth & Firestore
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {lastFirestoreError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-900 break-words">
            {lastFirestoreError}
          </div>
        )}

        {firebaseUser ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0B2240] truncate">
                  {firebaseUser.email || firebaseUser.displayName}
                </span>
                <span
                  className={`font-semibold ${
                    firebaseUser.emailVerified ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {firebaseUser.emailVerified ? 'E-mail vérifié' : 'Non vérifié'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-500 break-all">
                UID : {firebaseUser.uid}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <ShieldCheck
                  className={`w-3.5 h-3.5 ${
                    firestoreSyncActive ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <span className={firestoreSyncActive ? 'text-emerald-700' : 'text-slate-600'}>
                  {isAdminVerified
                    ? 'Accès administrateur Firestore actif (sync temps réel)'
                    : 'Connecté sans rôle administrateur Firestore (/admins)'}
                </span>
              </div>
            </div>

            {!firebaseUser.emailVerified && (
              <button
                type="button"
                disabled={busy}
                onClick={handleResendVerification}
                className="w-full py-2 px-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer disabled:opacity-50"
              >
                Renvoyer l’e-mail de vérification
              </button>
            )}

            {isAdminVerified && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSyncSeed}
                className="w-full py-2.5 px-4 rounded-lg bg-[#FF8C00] hover:bg-[#E07B00] text-[#0B2240] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>Synchroniser les données initiales vers Firestore</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Se déconnecter de Firebase</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B2240] hover:bg-[#133158] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4 text-[#FF8C00]" />
              <span>Continuer avec Google</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>ou E-mail / Mot de passe</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-1.5 rounded-md cursor-pointer ${
                  authMode === 'login' ? 'bg-white text-[#0B2240] shadow-xs' : 'text-slate-600'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-1.5 rounded-md cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white text-[#0B2240] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Créer un compte
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="diazfine@gmail.com"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0B2240]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mot de passe
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0B2240]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-lg bg-[#FF8C00] hover:bg-[#E07B00] text-[#0B2240] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {authMode === 'login'
                  ? 'Se connecter par e-mail'
                  : 'Créer le compte Firebase'}
              </button>
            </form>

            {authMode === 'login' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleResetPassword}
                className="w-full text-center text-[11px] font-semibold text-slate-500 hover:text-[#0B2240] cursor-pointer"
              >
                Mot de passe oublié ? Envoyer un lien de réinitialisation
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
