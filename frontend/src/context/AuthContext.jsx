import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  firebaseUpdateProfile,
} from '../services/firebase.js';
import api from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const syncWithBackend = async (fbUser, extra = {}) => {
    if (!fbUser) {
      setProfile(null);
      return null;
    }
    try {
      const { data } = await api.post('/auth/sync', {
        name: extra.name || fbUser.displayName,
        phone: extra.phone,
        photoURL: fbUser.photoURL,
      });
      setProfile(data.user);
      return data.user;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoadingAuth(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await syncWithBackend(fbUser);
      } else {
        setProfile(null);
      }
      setLoadingAuth(false);
    });
    return () => unsub();
  }, []);

  const login = async (email, password) => {
    if (!auth) throw new Error('Firebase Auth is not configured in frontend/.env');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return syncWithBackend(cred.user);
  };

  const register = async ({ name, email, phone, password }) => {
    if (!auth) throw new Error('Firebase Auth is not configured in frontend/.env');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await firebaseUpdateProfile(cred.user, { displayName: name });
    }
    return syncWithBackend(cred.user, { name, phone });
  };

  const loginWithGoogle = async () => {
    if (!auth) throw new Error('Firebase Auth is not configured in frontend/.env');
    const cred = await signInWithPopup(auth, googleProvider);
    return syncWithBackend(cred.user);
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Firebase Auth is not configured in frontend/.env');
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    if (auth) await signOut(auth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        user: profile,
        loadingAuth,
        isAdmin: profile?.role === 'admin',
        login,
        register,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile: () => syncWithBackend(firebaseUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
