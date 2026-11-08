import Link from "next/link";
import { Heart } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-center">
      <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
        <Heart className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-bold text-appText">404</h1>
      <h2 className="text-lg font-semibold text-appText mt-2">Halaman Tidak Ditemukan</h2>
      <p className="text-sm text-appText-light mt-2 max-w-xs">
        Sepertinya Anda sedang berkeliaran di tempat yang tidak dikenal. Mari kembali ke ruang privat yang aman.
      </p>
      <Link href="/" className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors">
        Kembali ke Beranda
      </Link>
    </div>
  );
}

