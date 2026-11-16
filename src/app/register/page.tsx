"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { updateSecurityCredentials } from "@/services/auth";
import { Mail, Lock, User, KeyRound, Check, Sparkles } from "lucide-react";
import { enableMockMode } from "@/lib/mockData";
import { useCustomization } from "@/context/CustomizationContext";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";

export default function RegisterPage() {
  const { customization } = useCustomization();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [passcode, setPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [textKey, setTextKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const toast = useToast();
  const supabase = createClient();

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !username) {
      toast.error("Harap lengkapi semua kolom pendaftaran.");
      return;
    }
    if (password.length < 6) {
      toast.error("Kata sandi minimal 6 karakter.");
      return;
    }
    setStep(2);
  };

  const handleFinalRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.length !== 6 || !/^\d{6}$/.test(passcode)) {
      toast.error("Passcode harus terdiri dari tepat 6 angka.");
      return;
    }
    if (passcode !== confirmPasscode) {
      toast.error("Konfirmasi passcode tidak cocok.");
      return;
    }

    setIsLoading(true);

    try {
      // 1. Sign up user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            username: username.trim(),
          },
        },
      });

      if (authError) throw authError;

      // 2. Wait a moment for trigger or update security credentials
      if (authData.user) {
        // Update passcode and optional text key
        await updateSecurityCredentials(passcode, textKey.trim() || undefined);
      }

      toast.success("Pendaftaran berhasil! Selamat datang di Kala.");
      router.push("/pair");
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Pendaftaran gagal";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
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
            Buat Ruang Privat Eksklusif Berdua
          </p>
        </div>

        <Card className="shadow-modal">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{step === 1 ? "Langkah 1: Akun Dasar" : "Langkah 2: Keamanan Eksklusif"}</CardTitle>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary/30 text-primary">
                {step}/2
              </span>
            </div>
            <CardDescription>
              {step === 1
                ? "Daftarkan akun Anda sebelum menghubungkan dengan pasangan."
                : "Atur Passcode 6-digit & Kunci Teks untuk perlindungan privasi ekstra."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 1 ? (
              <form onSubmit={handleStep1Submit} className="space-y-4">
                <Input
                  label="Nama Panggilan / Username"
                  placeholder="Contoh: Aisha atau Bima"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  leftIcon={<User className="h-4 w-4 text-appText-light" />}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4 text-appText-light" />}
                  required
                  autoComplete="email"
                />
                <Input
                  label="Kata Sandi Akun"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="h-4 w-4 text-appText-light" />}
                  required
                  autoComplete="new-password"
                />

                <Button type="submit" variant="primary" className="w-full mt-2">
                  Lanjut ke Pengaturan Keamanan
                </Button>
              </form>
            ) : (
              <form onSubmit={handleFinalRegister} className="space-y-4">
                <Input
                  label="6-Digit Passcode"
                  type="password"
                  maxLength={6}
                  placeholder="Contoh: 123456"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                  leftIcon={<Lock className="h-4 w-4 text-appText-light" />}
                  helperText="Passcode ini digunakan untuk membuka aplikasi dan vault tersembunyi"
                  required
                />
                <Input
                  label="Konfirmasi 6-Digit Passcode"
                  type="password"
                  maxLength={6}
                  placeholder="Ketik ulang 6 angka passcode"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value.replace(/\D/g, ""))}
                  leftIcon={<Check className="h-4 w-4 text-appText-light" />}
                  required
                />
                <Input
                  label="Kunci Teks Cadangan (Opsional)"
                  type="text"
                  placeholder="Contoh: pantai tempat pertama bertemu"
                  value={textKey}
                  onChange={(e) => setTextKey(e.target.value)}
                  leftIcon={<KeyRound className="h-4 w-4 text-appText-light" />}
                  helperText="Frasa rahasia jika sewaktu-waktu lupa passcode 6-digit"
                />

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep(1)}
                    disabled={isLoading}
                    className="w-1/3"
                  >
                    Kembali
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-2/3"
                    isLoading={isLoading}
                  >
                    Selesaikan Pendaftaran
                  </Button>
                </div>
              </form>
            )}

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
              Sudah memiliki akun?{" "}
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Masuk di sini
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

