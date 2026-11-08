"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Home,
  Image as ImageIcon,
  Heart,
  MessageSquareHeart,
  Compass,
  Sparkles,
} from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Vault", href: "/vault", icon: ImageIcon },
    { label: "Peluk", href: "/hug", icon: Heart },
    { label: "Cool-Down", href: "/cool-down", icon: MessageSquareHeart },
    { label: "Kencan", href: "/date-wheel", icon: Compass },
    { label: "Rencana", href: "/capsule-bucket", icon: Sparkles },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border shadow-card pb-safe">
      <div className="max-w-lg mx-auto flex items-center justify-around px-2 py-1.5">
        {navItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[11px] font-medium transition-all select-none",
                isActive
                  ? "text-primary font-semibold scale-105"
                  : "text-appText-light hover:text-appText"
              )}
            >
              <div className="relative">
                <Icon
                  className={cn(
                    "h-5 w-5 mb-0.5 transition-transform",
                    item.href === "/hug" && "text-accent fill-accent/20",
                    isActive && "stroke-[2.5px]"
                  )}
                />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />
                )}
              </div>
              <span className="mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

