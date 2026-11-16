"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Lock, Delete, KeyRound, Heart } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export const PasscodeLock: React.FC<{ onSuccess?: () => void }> = ({ onSuccess }) => {
  const { profile, unlockWithPasscode, unlockWithTextKey, signOut } = useAuth();
  const { customization } = useCustomization();
  const [digits, setDigits] = useState<string[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [useTextKeyMode, setUseTextKeyMode] = useState(false);
  const [textKeyInput, setTextKeyInput] = useState("");
  const toast = useToast();

  const handleComplete = useCallback(
    async (code: string) => {
      setIsVerifying(true);
      const success = await unlockWithPasscode(code);
      setIsVerifying(false);

      if (success) {
        toast.success("Akses terbuka");
        onSuccess?.();
      } else {
        setIsShaking(true);
        setTimeout(() => {
          setIsShaking(false);
          setDigits([]);
        }, 500);
        toast.error("Passcode salah, silakan coba lagi.");
      }
    },
    [unlockWithPasscode, onSuccess, toast]
  );

  const addDigit = useCallback(
    (digit: string) => {
      if (digits.length < 6 && !isVerifying) {
        const nextDigits = [...digits, digit];
        setDigits(nextDigits);
        if (nextDigits.length === 6) {
          handleComplete(nextDigits.join(""));
        }
      }
    },
    [digits, isVerifying, handleComplete]
  );

  const removeDigit = useCallback(() => {
    if (digits.length > 0 && !isVerifying) {
      setDigits(digits.slice(0, -1));
    }
  }, [digits, isVerifying]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (useTextKeyMode) return;
      if (e.key >= "0" && e.key <= "9") {
        addDigit(e.key);
      } else if (e.key === "Backspace") {
        removeDigit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [addDigit, removeDigit, useTextKeyMode]);

  const handleTextKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textKeyInput.trim()) return;
    setIsVerifying(true);
    const success = await unlockWithTextKey(textKeyInput);
    setIsVerifying(false);

    if (success) {
      toast.success("Akses terbuka dengan Kunci Teks");
      onSuccess?.();
    } else {
      toast.error("Kunci Teks tidak cocok.");
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-between bg-surface/95 backdrop-blur-md px-6 py-10 select-none">
      {/* Top Header */}
      <div className="flex flex-col items-center text-center mt-6">
        <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4 shadow-sm">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-semibold text-appText">Ruang Privat {customization.appName || "Kala"}</h1>
        <p className="text-sm text-appText-light mt-1">
          {profile?.username ? `Hai, ${profile.username}. Masukkan 6-digit Passcode:` : "Masukkan 6-digit Passcode Anda:"}
        </p>
      </div>

      {/* Main Interaction Area */}
      {!useTextKeyMode ? (
        <div className="flex flex-col items-center w-full max-w-xs my-auto">
          {/* PIN Indicators */}
          <div
            className={`flex items-center gap-4 my-8 transition-transform ${
              isShaking ? "animate-bounce text-status-error" : ""
            }`}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const isFilled = digits.length > idx;
              return (
                <div
                  key={idx}
                  className={`h-4 w-4 rounded-full transition-all duration-200 ${
                    isFilled
                      ? "bg-primary scale-110 shadow-sm"
                      : "border-2 border-border bg-background"
                  }`}
                />
              );
            })}
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-4 w-full">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => addDigit(num)}
                disabled={isVerifying}
                className="h-16 w-16 mx-auto rounded-full bg-surface border border-border/70 text-2xl font-medium text-appText hover:bg-secondary/20 active:scale-95 transition-all flex items-center justify-center shadow-xs"
              >
                {num}
              </button>
            ))}
            <div className="flex items-center justify-center">
              {profile?.text_key_hash && (
                <button
                  type="button"
                  onClick={() => setUseTextKeyMode(true)}
                  className="p-3 text-appText-light hover:text-primary transition-colors text-xs flex flex-col items-center"
                  title="Kunci Teks"
                >
                  <KeyRound className="h-5 w-5 mb-0.5" />
                  <span>Kunci</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => addDigit("0")}
              disabled={isVerifying}
              className="h-16 w-16 mx-auto rounded-full bg-surface border border-border/70 text-2xl font-medium text-appText hover:bg-secondary/20 active:scale-95 transition-all flex items-center justify-center shadow-xs"
            >
              0
            </button>
            <button
              type="button"
              onClick={removeDigit}
              disabled={isVerifying || digits.length === 0}
              className="h-16 w-16 mx-auto rounded-full text-appText-light hover:text-appText active:scale-95 transition-all flex items-center justify-center disabled:opacity-30"
              aria-label="Hapus digit"
            >
              <Delete className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleTextKeySubmit} className="w-full max-w-sm flex flex-col gap-4 my-auto">
          <Input
            label="Kunci Teks Cadangan"
            placeholder="Masukkan frasa rahasia Anda"
            type="password"
            value={textKeyInput}
            onChange={(e) => setTextKeyInput(e.target.value)}
            helperText="Gunakan frasa teks rahasia yang Anda buat saat pendaftaran"
            autoFocus
          />
          <Button type="submit" variant="primary" isLoading={isVerifying}>
            Buka Kunci
          </Button>
          <Button
            type="button"
            variant="tertiary"
            onClick={() => setUseTextKeyMode(false)}
            className="text-xs text-center"
          >
            Kembali ke 6-digit Passcode
          </Button>
        </form>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between w-full max-w-sm text-xs text-appText-light pt-4">
        <button
          onClick={signOut}
          className="hover:text-status-error transition-colors"
        >
          Keluar Akun
        </button>
        <span className="flex items-center gap-1">
          <Heart className="h-3.5 w-3.5 text-accent fill-accent" /> {customization.appName || "Kala"} Safe Space
        </span>
      </div>
    </div>
  );
};

