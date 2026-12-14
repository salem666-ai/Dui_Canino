import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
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
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { ClinicRecord } from '../types/pet';
import { SUPER_ADMIN_EMAIL } from '../utils/petLogic';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isSuperAdmin: boolean;
  clinic: ClinicRecord | null;
  isApprovedVet: boolean;
  loadingClinic: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshClinicProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [loadingClinic, setLoadingClinic] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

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
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void loadClinicForUser(firebaseUser);
    });
    return unsub;
  }, [loadClinicForUser]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Error al autenticar con Google. Permite ventanas emergentes e intenta de nuevo.');
      }
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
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
        isSuperAdmin,
        clinic,
        isApprovedVet,
        loadingClinic,
        authError,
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
