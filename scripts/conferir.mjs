// Testa o Supabase de verdade: envia uma foto minúscula, tenta coisas proibidas e apaga tudo.
import { randomUUID } from "node:crypto";
import { conectar, lerEnv, sair } from "./comum.mjs";

const env = lerEnv();
const sb = conectar(env);
let falhas = 0;

async function deve(nome, acao) {
  let motivo = "";
  try {
    const r = await Promise.race([acao(), new Promise((ok) => setTimeout(() => ok("sem resposta em 20 s"), 20000))]);
    if (typeof r === "string") motivo = r;
  } catch (e) { motivo = e?.message ?? String(e); }
  if (motivo) falhas++;
  console.log(`${motivo ? "FALHOU" : "OK    "} ${nome}${motivo ? `  (${motivo})` : ""}`);
  return !motivo;
}
const certo = ({ error }) => error?.message;
const negado = ({ error, data }) => (error || !data || data.length === 0 ? undefined : "foi permitido");

if (!(await deve("Entrada sem login", async () => certo(await sb.auth.signInAnonymously())))) {
  sair("Ative em Authentication > Sign In / Providers: Allow anonymous sign-ins.");
}
const uid = (await sb.auth.getSession()).data.session.user.id;
const id = randomUUID();
const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
const linha = { id, uid, nome: "Teste", missao: "", tem_mini: false, largura: 1, altura: 1 };
const arq = sb.storage.from("fotos");
const tipo = { contentType: "image/jpeg" };
const entrar = (codigo_festa) => sb.rpc("entrar_na_festa", { codigo_festa });

if (!(await deve("Bloquear código errado", async () => {
  const { data, error } = await entrar("codigoerrado123");
  return error?.message ?? (data === false ? undefined : "foi permitido");
}))) sair("Rode o arquivo supabase/rodar-no-supabase.sql no SQL Editor do Supabase.");
await deve("Bloquear envio de quem não tem o código", async () => negado(await arq.upload(`${uid}/${id}.jpg`, jpg, tipo)));
await deve("Entrar com o código da festa", async () => {
  const { data, error } = await entrar(env.CODIGO_FESTA);
  return error?.message ?? (data === true ? undefined : "código recusado: rode o SQL de novo");
});

let chegou;
const aviso = new Promise((ok) => { chegou = ok; });
await deve("Ligar o mural ao vivo", () => new Promise((ok) => {
  sb.channel("teste").on("postgres_changes", { event: "INSERT", schema: "public", table: "fotos" }, () => chegou())
    .subscribe((s, e) => { if (s === "SUBSCRIBED") ok(); else if (s === "CHANNEL_ERROR") ok(e?.message ?? s); });
}));
await new Promise((r) => setTimeout(r, 2500));

await deve("Enviar o arquivo da foto", async () => certo(await arq.upload(`${uid}/${id}.jpg`, jpg, tipo)));
await deve("Registrar a foto no mural", async () => certo(await sb.from("fotos").insert(linha)));
await deve("Receber a foto ao vivo", () => aviso);
await deve("Ler o mural", async () => {
  const { data, error } = await sb.from("fotos").select("id").eq("id", id);
  return error?.message ?? (data.length === 1 ? undefined : "a foto não apareceu");
});
await deve("Abrir a imagem pelo endereço", async () => {
  const r = await fetch(arq.getPublicUrl(`${uid}/${id}.jpg`).data.publicUrl);
  return r.ok ? undefined : `HTTP ${r.status}`;
});
await deve("Bloquear foto em nome de outro celular", async () => negado(await sb.from("fotos").insert({ ...linha, id: randomUUID(), uid: randomUUID() }).select()));
await deve("Bloquear arquivo que não é foto", async () => negado(await arq.upload(`${uid}/${id}.html`, "x", { contentType: "text/html" })));
await deve("Bloquear convidado mexendo no painel", async () => negado(await sb.from("festa").update({ aberta: true }).eq("id", 1).select()));
await deve("Apagar a própria foto", async () => {
  const a = await sb.from("fotos").delete().eq("id", id).select("id");
  const b = await arq.remove([`${uid}/${id}.jpg`]);
  return a.error?.message ?? b.error?.message ?? (a.data.length && b.data.length ? undefined : "não apagou");
});

console.log(falhas ? `\n${falhas} item(ns) com problema.` : "\nTudo certo com o Supabase.");
process.exit(falhas ? 1 : 0);
