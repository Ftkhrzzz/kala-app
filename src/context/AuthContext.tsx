"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { Profile, Couple } from "@/types/database";
import { getCurrentUserProfile, verifyPasscode, verifyTextKey } from "@/services/auth";
import { clearAppCache } from "@/lib/appCache";

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  partner: Profile | null;
  couple: Couple | null;
  partnerDisplayName: string;
  loading: boolean;
  isUnlocked: boolean;
  refreshUserData: () => Promise<void>;
  unlockWithPasscode: (passcode: string) => Promise<boolean>;
  unlockWithTextKey: (key: string) => Promise<boolean>;
  lockApp: () => void;
  signOut: () => Promise<void>;
}

const UNLOCK_STORAGE_KEY = "kala_app_unlocked";

function persistUnlocked(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(UNLOCK_STORAGE_KEY, "1");
  } catch {
    // ignore
  }
}

function clearUnlocked(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const supabase = createClient();

  const refreshUserData = useCallback(async () => {
    try {
      const { profile: p, partner: part, couple: c } = await getCurrentUserProfile();
      setProfile(p);
      setPartner(part);
      setCouple(c);

      // If user hasn't set up a passcode yet, consider unlocked so they can complete setup
      if (p && !p.passcode_hash) {
        persistUnlocked();
        setIsUnlocked(true);
      }
    } catch (err) {
      console.error("Error refreshing user data:", err);
    }
  }, []);

  useEffect(() => {
    // Initial session check
    supabase.auth
      .getUser()
      .then(({ data: { user: currentUser } }) => {
        setUser(currentUser);
        if (currentUser) {
          refreshUserData().finally(() => setLoading(false));
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn("Supabase auth check failed:", err);
        setLoading(false);
      });

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const sessionUser = session?.user || null;
        if (sessionUser) {
          setUser(sessionUser);
          await refreshUserData();
        } else if (event === "SIGNED_OUT") {
          clearUnlocked();
          clearAppCache();
          setUser(null);
          setProfile(null);
          setPartner(null);
          setCouple(null);
          setIsUnlocked(false);
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, refreshUserData]);

  const unlockWithPasscode = async (passcode: string): Promise<boolean> => {
    if (!profile?.passcode_hash) {
      persistUnlocked();
      setIsUnlocked(true);
      return true;
    }
    const isValid = await verifyPasscode(passcode, profile.passcode_hash);
    if (isValid) {
      persistUnlocked();
      setIsUnlocked(true);
    }
    return isValid;
  };

  const unlockWithTextKey = async (key: string): Promise<boolean> => {
    if (!profile?.text_key_hash) return false;
    const isValid = await verifyTextKey(key, profile.text_key_hash);
    if (isValid) {
      persistUnlocked();
      setIsUnlocked(true);
    }
    return isValid;
  };

  const lockApp = () => {
    if (profile?.passcode_hash) {
      clearUnlocked();
      setIsUnlocked(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    clearUnlocked();
    clearAppCache();
    setUser(null);
    setProfile(null);
    setPartner(null);
    setCouple(null);
    setIsUnlocked(false);
  };

  const partnerDisplayName = (() => {
    if (!partner) return "Pasangan";
    if (couple && profile) {
      if (couple.user1_id === profile.id && couple.user1_nickname_for_user2) {
        return couple.user1_nickname_for_user2;
      }
      if (couple.user2_id === profile.id && couple.user2_nickname_for_user1) {
        return couple.user2_nickname_for_user1;
      }
    }
    return partner.username;
  })();

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        partner,
        couple,
        partnerDisplayName,
        loading,
        isUnlocked,
        refreshUserData,
        unlockWithPasscode,
        unlockWithTextKey,
        lockApp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

