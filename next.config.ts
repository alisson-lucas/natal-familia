import type { NextConfig } from "next";

// Sem isto, o site iria ao ar em demonstração e as fotos da festa se perderiam.
const obrigatorias = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"];
const faltando = obrigatorias.filter((n) => !process.env[n]);
if (process.env.VERCEL && faltando.length) {
  throw new Error(`Cadastre na Vercel, em Settings > Environment Variables: ${faltando.join(", ")}`);
}

// Gera um site estático, publicado na Vercel.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
