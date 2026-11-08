"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Error:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#F7FAFC] text-[#2D3748] font-sans">
        <div className="max-w-sm w-full space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto text-2xl font-bold">
            !
          </div>
          <h2 className="text-xl font-bold">Terjadi Kesalahan Sistem</h2>
          <p className="text-sm text-gray-500">
            Aplikasi mengalami kendala saat memuat halaman.
          </p>
          <button
            onClick={() => reset()}
            className="w-full py-2.5 px-4 rounded-xl bg-[#6B46C1] text-white font-medium hover:opacity-90 transition-opacity"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </body>
    </html>
  );
}

