// Gera o código secreto e o SQL que configura o Supabase.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { festa, lerEnv, sair } from "./comum.mjs";

const exemplo = readFileSync(".env.example", "utf8");
const chaves = [...exemplo.matchAll(/^([A-Z_]+)=/gm)].map((m) => m[1]);
const saida = "supabase/rodar-no-supabase.sql";

if (!existsSync(".env.local")) writeFileSync(".env.local", exemplo);
let env = lerEnv();
const ausentes = chaves.filter((k) => !(k in env));
if (ausentes.length) appendFileSync(".env.local", `\n${ausentes.map((k) => `${k}=`).join("\n")}\n`);
if (!env.CODIGO_FESTA) {
  const codigo = randomBytes(9).toString("hex");
  writeFileSync(".env.local", readFileSync(".env.local", "utf8").replace(/^CODIGO_FESTA=.*$/m, `CODIGO_FESTA=${codigo}`));
}
env = lerEnv();

const faltando = chaves.filter((k) => !env[k] && k !== "ENDERECO_SITE");
if (faltando.length) sair(`Falta preencher no arquivo .env.local:\n  ${faltando.join("\n  ")}\n\nDepois rode de novo: npm run preparar`);

const chave = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let papel = "";
try { papel = JSON.parse(Buffer.from(chave.split(".")[1], "base64url")).role; } catch { /* chave no formato novo */ }
if (chave.startsWith("sb_secret_") || papel === "service_role") {
  sair("A chave do .env.local é a secreta, que dá acesso total e não pode ir para o site.\nTroque pela publishable (sb_publishable_...) ou pela anon.");
}
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.NEXT_PUBLIC_SUPABASE_URL)) sair("NEXT_PUBLIC_SUPABASE_URL deve ser como https://abcdefgh.supabase.co");
if (!/^[a-zA-Z0-9]{12,60}$/.test(env.CODIGO_FESTA)) sair("CODIGO_FESTA deve ter de 12 a 60 letras e números.");
if (!/^[^\s'"\\]+@[^\s'"\\]+$/.test(env.EMAIL_ADMIN)) sair("EMAIL_ADMIN não parece um e-mail válido.");

const limite = `${festa.enviosAte}T23:59:59-03:00`; // fim do dia, horário de Brasília
if (Number.isNaN(Date.parse(limite))) sair('Em festa.config.json, "enviosAte" deve ser uma data como 2027-01-07.');

writeFileSync(saida, readFileSync("supabase/modelo.sql", "utf8")
  .replaceAll("__CODIGO__", env.CODIGO_FESTA)
  .replaceAll("__ADMIN__", env.EMAIL_ADMIN)
  .replaceAll("__LIMITE__", limite));

const site = (env.ENDERECO_SITE || "https://SEU-SITE.vercel.app").replace(/\/+$/, "");
console.log(`
Tudo preparado. Envios abertos até ${festa.enviosAte}.

No Supabase, abra o SQL Editor, cole o conteúdo deste arquivo e clique em Run:
  ${saida}

Depois de publicar, os endereços serão:
  Enviar fotos  ${site}/?f=${env.CODIGO_FESTA}
  QR codes      ${site}/qrcodes?f=${env.CODIGO_FESTA}
  TV da sala    ${site}/tv?f=${env.CODIGO_FESTA}
  Seu painel    ${site}/painel?f=${env.CODIGO_FESTA}

Para ver no computador, troque o começo por http://localhost:3000
`);
