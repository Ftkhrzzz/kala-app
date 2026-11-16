"use client";

import React from "react";
import { AppLogo } from "@/types/customization";
import {
  HeartHandshake,
  Heart,
  Sparkles,
  Infinity as InfinityIcon,
  Flame,
  Moon,
  Sun,
  Crown,
  Compass,
  Coffee,
  Lock,
} from "lucide-react";

interface AppBrandIconProps {
  logo?: AppLogo;
  className?: string;
  iconClassName?: string;
}

export const AppBrandIcon: React.FC<AppBrandIconProps> = ({
  logo = { type: "preset", value: "heart-handshake" },
  className = "h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-xs",
  iconClassName = "h-5 w-5",
}) => {
  if (logo.type === "image" && logo.value) {
    return (
      <div className={`overflow-hidden shrink-0 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logo.value}
          alt="App Logo"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (logo.type === "emoji" && logo.value) {
    return (
      <div className={`shrink-0 select-none ${className}`}>
        <span className="text-base leading-none">{logo.value}</span>
      </div>
    );
  }

  // Preset Icons
  const renderPreset = () => {
    switch (logo.value) {
      case "heart":
        return <Heart className={iconClassName} />;
      case "sparkles":
        return <Sparkles className={iconClassName} />;
      case "infinity":
        return <InfinityIcon className={iconClassName} />;
      case "flame":
        return <Flame className={iconClassName} />;
      case "moon":
        return <Moon className={iconClassName} />;
      case "sun":
        return <Sun className={iconClassName} />;
      case "crown":
        return <Crown className={iconClassName} />;
      case "compass":
        return <Compass className={iconClassName} />;
      case "coffee":
        return <Coffee className={iconClassName} />;
      case "lock":
        return <Lock className={iconClassName} />;
      case "heart-handshake":
      default:
        return <HeartHandshake className={iconClassName} />;
    }
  };

  return (
    <div className={`shrink-0 ${className}`}>
      {renderPreset()}
    </div>
  );
};
