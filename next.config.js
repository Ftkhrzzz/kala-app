const {
  default: withPWAInit,
  runtimeCaching: defaultRuntimeCaching,
} = require("@ducanh2912/next-pwa");

const filteredRuntimeCaching = defaultRuntimeCaching.filter(
  (entry) =>
    !["static-video-assets", "static-audio-assets", "cross-origin"].includes(
      entry && entry.options && entry.options.cacheName
    )
);

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  cacheStartUrl: false,
  reloadOnOnline: false,
  fallbacks: {
    document: "/offline",
  },
  workboxOptions: {
    cleanupOutdatedCaches: true,
    skipWaiting: true,
    clientsClaim: true,
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/.*\.(?:r2\.cloudflarestorage\.com|cloudinary\.com|supabase\.co)\/.*/i,
        handler: "NetworkOnly",
      },
      {
        urlPattern: /\.(?:mp4|mov|m4v|webm|3gp|mkv|mp3|wav|ogg|m4a)(?:\?.*)?$/i,
        handler: "NetworkOnly",
      },
      {
        urlPattern: ({ sameOrigin }) => !sameOrigin,
        handler: "NetworkOnly",
      },
      ...filteredRuntimeCaching,
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

module.exports = withPWA(nextConfig);

