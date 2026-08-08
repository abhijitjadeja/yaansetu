import type { NextConfig } from "next";

const fallbackSupabaseHostname = "dtubvmphxqeafdkyizdb.supabase.co";

function getSupabaseHostnames() {
  const supabaseUrls = [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_URL,
  ];

  const hostnames = new Set<string>([fallbackSupabaseHostname]);

  for (const supabaseUrl of supabaseUrls) {
    if (!supabaseUrl || supabaseUrl === "your_project_url") {
      continue;
    }

    try {
      hostnames.add(new URL(supabaseUrl).hostname);
    } catch {
      continue;
    }
  }

  return Array.from(hostnames);
}

const supabaseHostnames = getSupabaseHostnames();

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.67"],
  transpilePackages: ["@repo/db", "@repo/ui"],
  experimental: {
    serverActions: {
      bodySizeLimit: "15mb",
    },
  },
  images: {
    // Supabase already resizes vehicle images through /storage/v1/render/image.
    // Avoid wrapping those URLs in Vercel's optimizer, which rejects mismatched
    // runtime/build-time hosts with OPTIMIZED_EXTERNAL_IMAGE_REQUEST_UNAUTHORIZED.
    unoptimized: true,
    remotePatterns: supabaseHostnames.flatMap((supabaseHostname) => [
      {
        protocol: "https",
        hostname: supabaseHostname,
        pathname: "/storage/v1/object/public/vehicle-photos/**",
      },
      {
        protocol: "https",
        hostname: supabaseHostname,
        pathname: "/storage/v1/render/image/public/vehicle-photos/**",
      },
      {
        protocol: "https",
        hostname: supabaseHostname,
        pathname: "/storage/v1/object/public/brand-assets/**",
      },
    ]),
  },
};

export default nextConfig;
