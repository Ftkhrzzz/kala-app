"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { Profile, Couple } from "@/types/database";
import { getCurrentUserProfile, verifyPasscode, verifyTextKey } from "@/services/auth";
import {
  isLocalDemoActive,
  disableLocalDemo,
  LOCAL_DEMO_USER,
  LOCAL_DEMO_PROFILE,
  LOCAL_DEMO_PARTNER,
  LOCAL_DEMO_COUPLE,
} from "@/lib/localDemo";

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

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);

  const supabase = createClient();

  const refreshUserData = useCallback(async () => {
    if (isLocalDemoActive()) {
      setUser(LOCAL_DEMO_USER);
      setProfile(LOCAL_DEMO_PROFILE);
      setPartner(LOCAL_DEMO_PARTNER);
      setCouple(LOCAL_DEMO_COUPLE);
      return;
    }
    try {
      const { profile: p, partner: part, couple: c } = await getCurrentUserProfile();
      setProfile(p);
      setPartner(part);
      setCouple(c);

      // If user hasn't set up a passcode yet, consider unlocked so they can complete setup
      if (p && !p.passcode_hash) {
        setIsUnlocked(true);
      }
    } catch (err) {
      console.error("Error refreshing user data:", err);
    }
  }, []);

  useEffect(() => {
    if (isLocalDemoActive()) {
      setUser(LOCAL_DEMO_USER);
      setProfile(LOCAL_DEMO_PROFILE);
      setPartner(LOCAL_DEMO_PARTNER);
      setCouple(LOCAL_DEMO_COUPLE);
      setIsUnlocked(true);
      setLoading(false);
      return;
    }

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
      async (_event, session) => {
        const sessionUser = session?.user || null;
        setUser(sessionUser);
        if (sessionUser) {
          await refreshUserData();
        } else {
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
      setIsUnlocked(true);
      return true;
    }
    const isValid = await verifyPasscode(passcode, profile.passcode_hash);
    if (isValid) {
      setIsUnlocked(true);
    }
    return isValid;
  };

  const unlockWithTextKey = async (key: string): Promise<boolean> => {
    if (!profile?.text_key_hash) return false;
    const isValid = await verifyTextKey(key, profile.text_key_hash);
    if (isValid) {
      setIsUnlocked(true);
    }
    return isValid;
  };

  const lockApp = () => {
    if (profile?.passcode_hash) {
      setIsUnlocked(false);
    }
  };

  const signOut = async () => {
    if (isLocalDemoActive()) {
      disableLocalDemo();
      setUser(null);
      setProfile(null);
      setPartner(null);
      setCouple(null);
      setIsUnlocked(false);
      return;
    }
    await supabase.auth.signOut();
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

