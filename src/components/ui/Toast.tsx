"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
  href?: string;
}

interface NotifyOptions {
  title?: string;
  href?: string;
  type?: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  notify: (message: string, options?: NotifyOptions) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const router = useRouter();

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (item: Omit<ToastItem, "id">) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev.slice(-1), { ...item, id }]);

      setTimeout(() => {
        removeToast(id);
      }, item.href ? 4200 : 2800);
    },
    [removeToast]
  );

  const addToast = useCallback(
    (message: string, type: ToastType = "info") => {
      pushToast({ message, type });
    },
    [pushToast]
  );

  const notify = useCallback(
    (message: string, options?: NotifyOptions) => {
      pushToast({
        message,
        type: options?.type || "info",
        title: options?.title,
        href: options?.href,
      });
    },
    [pushToast]
  );

  const contextValue: ToastContextType = {
    toast: addToast,
    notify,
    success: (msg) => addToast(msg, "success"),
    error: (msg) => addToast(msg, "error"),
    warning: (msg) => addToast(msg, "warning"),
    info: (msg) => addToast(msg, "info"),
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {/* Toast Render Container: Compact top banner below TopBar */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 w-full max-w-sm px-4 pointer-events-none">
        {toasts.map((t) => {
          const icons = {
            success: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />,
            error: <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />,
            warning: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />,
            info: <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />,
          };

          return (
            <div
              key={t.id}
              onClick={() => {
                removeToast(t.id);
                if (t.href) {
                  router.push(t.href);
                }
              }}
              className={cn(
                "pointer-events-auto flex items-start gap-2.5 py-2.5 px-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-appText transition-all cursor-pointer select-none w-full max-w-[340px]",
                "animate-in fade-in slide-in-from-top-2 duration-200 active:scale-98"
              )}
              style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
            >
              {icons[t.type]}
              <div className="min-w-0 flex-1 leading-snug">
                {t.title && <p className="font-bold text-appText text-[11px]">{t.title}</p>}
                <p className="break-words">{t.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

