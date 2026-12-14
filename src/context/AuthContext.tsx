import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  popupRedirectResolver,
} from '../firebase';
import { ClinicRecord } from '../types/pet';
import { SUPER_ADMIN_EMAIL } from '../utils/petLogic';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  isEmbeddedIframe: boolean;
  isSuperAdmin: boolean;
  clinic: ClinicRecord | null;
  isApprovedVet: boolean;
  loadingClinic: boolean;
  authError: string | null;
  authErrorCode: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshClinicProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseAuthError(err: unknown): { code: string; message: string } {
  const errorObj = err as { code?: string; message?: string } | null;
  const code = typeof errorObj?.code === 'string' ? errorObj.code : 'auth/unknown';
  const rawMessage = typeof errorObj?.message === 'string' ? errorObj.message : String(err);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'El navegador bloqueó la ventana emergente de Google para este dominio. Si estás viendo la app dentro de una vista previa embebida, ábrela en una pestaña nueva e intenta de nuevo.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `El dominio actual (${host}) no está autorizado en Firebase Authentication. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains o abre la URL oficial de la app.`,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message:
          'Ya había una ventana de Google abriéndose. Espera un momento o vuelve a hacer clic.',
      };
    case 'auth/internal-error':
    case 'auth/missing-initial-state':
    case 'auth/web-storage-unsupported':
      return {
        code,
        message:
          'El navegador restringió cookies o almacenamiento dentro de esta vista embebida. Abre la aplicación en una pestaña nueva para iniciar sesión con Google sin bloqueos.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message:
          'Error de red al conectar con Google. Verifica tu conexión o desactiva bloqueadores de rastreadores para este sitio.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'El inicio de sesión con Google no está habilitado en este proyecto de Firebase.',
      };
    default:
      return {
        code,
        message: `No se pudo completar el inicio de sesión (${code}). ${rawMessage}`,
      };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [loadingClinic, setLoadingClinic] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const isEmbeddedIframe = (() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const isSuperAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
  );

  const loadClinicForUser = useCallback(async (activeUser: User | null) => {
    if (!activeUser || !activeUser.email || !activeUser.emailVerified) {
      setClinic(null);
      setLoadingClinic(false);
      return;
    }

    setLoadingClinic(true);
    const uidPath = `clinics/${activeUser.uid}`;
    try {
      const ownSnap = await getDoc(doc(db, 'clinics', activeUser.uid));
      if (ownSnap.exists()) {
        setClinic({ id: ownSnap.id, ...(ownSnap.data() as Omit<ClinicRecord, 'id'>) });
        setLoadingClinic(false);
        return;
      }

      // Check if Super Admin pre-authorized this email before first login
      const inviteQuery = query(
        collection(db, 'clinics'),
        where('email', '==', activeUser.email.toLowerCase()),
        limit(5)
      );
      const inviteSnap = await getDocs(inviteQuery);
      const approvedInvite = inviteSnap.docs.find((d) => d.data().status === 'aprobada');

      if (approvedInvite) {
        const invData = approvedInvite.data() as Omit<ClinicRecord, 'id'>;
        const boundPayload = {
          uid: activeUser.uid,
          email: activeUser.email.toLowerCase(),
          clinicName: invData.clinicName,
          jvpmLicense: invData.jvpmLicense || '',
          department: invData.department || 'San Salvador',
          municipality: invData.municipality || 'San Salvador',
          phone: invData.phone || '70001234',
          status: 'aprobada' as const,
          claimedFromId: approvedInvite.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'clinics', activeUser.uid), boundPayload);
        setClinic({
          id: activeUser.uid,
          ...invData,
          uid: activeUser.uid,
          status: 'aprobada',
          claimedFromId: approvedInvite.id,
        });
      } else if (inviteSnap.docs.length > 0) {
        const first = inviteSnap.docs[0];
        setClinic({ id: first.id, ...(first.data() as Omit<ClinicRecord, 'id'>) });
      } else {
        setClinic(null);
      }
    } catch (error) {
      console.warn('No se pudo cargar perfil de veterinaria:', uidPath, error);
      setClinic(null);
    } finally {
      setLoadingClinic(false);
    }
  }, []);

  useEffect(() => {
    void getRedirectResult(auth, popupRedirectResolver).catch(() => {
      // Ignore empty/unrelated redirect results
    });

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void loadClinicForUser(firebaseUser);
    });
    return unsub;
  }, [loadClinicForUser]);

  const signInWithGoogle = async () => {
    if (signingIn) return;
    setAuthError(null);
    setAuthErrorCode(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider, popupRedirectResolver);
    } catch (err) {
      const errorObj = err as { code?: string; message?: string } | null;
      const code = errorObj?.code ?? '';
      console.error('Firebase Google Auth error:', code, err);
      if (code === 'auth/popup-closed-by-user') {
        return;
      }
      const formatted = formatFirebaseAuthError(err);
      setAuthErrorCode(formatted.code);
      setAuthError(formatted.message);
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signOut(auth);
      setClinic(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'auth/signOut');
    }
  };

  const refreshClinicProfile = async () => {
    await loadClinicForUser(auth.currentUser);
  };

  const isApprovedVet = Boolean(clinic && clinic.status === 'aprobada');

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        isEmbeddedIframe,
        isSuperAdmin,
        clinic,
        isApprovedVet,
        loadingClinic,
        authError,
        authErrorCode,
        signInWithGoogle,
        signOutUser,
        refreshClinicProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
