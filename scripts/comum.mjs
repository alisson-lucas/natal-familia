import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

export function lerEnv() {
  const env = {};
  if (!existsSync(".env.local")) return env;
  for (const linha of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["',]+$/g, "");
  }
  return env;
}

export const festa = JSON.parse(readFileSync("festa.config.json", "utf8"));

export function conectar(env) {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || !env.CODIGO_FESTA) {
    sair("Rode antes: npm run preparar");
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
}

export function sair(msg) {
  console.error(`\n${msg}\n`);
  process.exit(1);
}
