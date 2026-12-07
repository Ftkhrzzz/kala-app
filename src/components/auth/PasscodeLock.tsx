"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";
import { Delete, KeyRound } from "lucide-react";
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
      onSuccess?.();
    } else {
      toast.error("Kunci Teks tidak cocok.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-between px-6 py-12 pt-safe pb-safe select-none"
      style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
    >
      {/* Top Header: Minimal Logo + Single Short Label */}
      <div className="flex flex-col items-center text-center mt-4">
        <AppBrandIcon
          logo={customization.logo}
          className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-sm"
          iconClassName="h-7 w-7"
        />
        <p className="text-sm font-medium text-appText-light mt-3">
          {useTextKeyMode ? "Kunci Cadangan" : "Passcode"}
        </p>
      </div>

      {/* Main Interaction Area */}
      {!useTextKeyMode ? (
        <div className="flex flex-col items-center w-full max-w-[280px] my-auto">
          {/* PIN Indicators */}
          <div
            className={`flex items-center gap-4 mb-9 transition-transform ${
              isShaking ? "animate-bounce text-status-error" : ""
            }`}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const isFilled = digits.length > idx;
              return (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full transition-all duration-200 ${
                    isFilled
                      ? "bg-primary scale-110 shadow-2xs"
                      : "border-2 border-border bg-transparent"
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
                className="h-16 w-16 mx-auto rounded-full bg-surface-muted/70 border border-border/60 text-2xl font-medium text-appText hover:bg-surface-muted active:scale-95 transition-all flex items-center justify-center cursor-pointer"
              >
                {num}
              </button>
            ))}
            <div className="flex items-center justify-center">
              {profile?.text_key_hash && (
                <button
                  type="button"
                  onClick={() => setUseTextKeyMode(true)}
                  className="h-16 w-16 mx-auto rounded-full text-appText-light hover:text-primary active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                  title="Kunci cadangan"
                  aria-label="Kunci cadangan"
                >
                  <KeyRound className="h-5 w-5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => addDigit("0")}
              disabled={isVerifying}
              className="h-16 w-16 mx-auto rounded-full bg-surface-muted/70 border border-border/60 text-2xl font-medium text-appText hover:bg-surface-muted active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={removeDigit}
              disabled={isVerifying || digits.length === 0}
              className="h-16 w-16 mx-auto rounded-full text-appText-light hover:text-appText active:scale-95 transition-all flex items-center justify-center disabled:opacity-30 cursor-pointer"
              aria-label="Hapus digit"
            >
              <Delete className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleTextKeySubmit} className="w-full max-w-xs flex flex-col gap-3 my-auto">
          <Input
            placeholder="Masukkan kunci cadangan"
            type="password"
            value={textKeyInput}
            onChange={(e) => setTextKeyInput(e.target.value)}
            autoFocus
          />
          <Button type="submit" variant="primary" isLoading={isVerifying}>
            Buka
          </Button>
          <Button
            type="button"
            variant="tertiary"
            onClick={() => setUseTextKeyMode(false)}
            className="text-xs text-center"
          >
            Pakai Passcode
          </Button>
        </form>
      )}

      {/* Footer Action */}
      <div className="pt-2">
        <button
          type="button"
          onClick={signOut}
          className="text-xs text-appText-light/70 hover:text-status-error transition-colors cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </div>
  );
};

