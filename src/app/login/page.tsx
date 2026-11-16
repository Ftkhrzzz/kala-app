"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { Mail, Lock, Sparkles } from "lucide-react";
import { enableMockMode } from "@/lib/mockData";
import { useCustomization } from "@/context/CustomizationContext";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";

export default function LoginPage() {
  const { customization } = useCustomization();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Harap isi email dan kata sandi.");
      return;
    }

    setIsLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setIsLoading(false);

    if (error) {
      toast.error(`Gagal masuk: ${error.message}`);
    } else {
      toast.success("Berhasil masuk!");
      router.push("/");
    }
  };

  const handleEnableDemo = () => {
    enableMockMode();
    toast.success("Mode Demo Lokal diaktifkan! Passcode: 123456");
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        {/* Logo and Tagline */}
        <div className="text-center mb-8">
          <div className="inline-flex mb-3">
            <AppBrandIcon
              logo={customization.logo}
              className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-lg"
              iconClassName="h-8 w-8"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-appText">
            {customization.appName || "Kala"}
          </h1>
          <p className="text-sm text-appText-light mt-1">
            {customization.tagline || "Your Private Space, Together."}
          </p>
        </div>

        <Card className="shadow-modal">
          <CardHeader>
            <CardTitle>Masuk ke Ruang Anda</CardTitle>
            <CardDescription>
              Masuk dengan akun yang telah terdaftar untuk membuka ruang privat bersama pasangan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Email"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                required
                autoComplete="email"
              />
              <Input
                label="Kata Sandi"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                required
                autoComplete="current-password"
              />

              <Button type="submit" variant="primary" className="w-full mt-2" isLoading={isLoading}>
                Masuk
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-surface px-2 text-appText-light font-medium">Uji Coba Cepat</span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              className="w-full border-dashed border-primary/50 text-primary hover:bg-primary/5 gap-2"
              onClick={handleEnableDemo}
            >
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Coba dengan Mode Demo Lokal</span>
            </Button>

            <div className="text-center text-sm text-appText-light mt-6">
              Belum memiliki akun?{" "}
              <Link href="/register" className="font-semibold text-primary hover:underline">
                Daftar Sekarang
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

