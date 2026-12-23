// Baixa todas as fotos para a pasta fotos-baixadas. Pode rodar de novo: só pega o que falta.
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { conectar, lerEnv, sair } from "./comum.mjs";

const env = lerEnv();
const sb = conectar(env);
const login = await sb.auth.signInAnonymously();
if (login.error) sair(`Não entrou no Supabase: ${login.error.message}`);
const { data: entrou, error: erroEntrada } = await sb.rpc("entrar_na_festa", { codigo_festa: env.CODIGO_FESTA });
if (!entrou) sair(`O código da festa não foi aceito. ${erroEntrada?.message ?? ""}`);

const fotos = [];
for (;;) {
  const { data, error } = await sb.from("fotos").select("*").order("criado_em").order("id").range(fotos.length, fotos.length + 499);
  if (error) sair(`Não leu o mural: ${error.message}`);
  fotos.push(...data);
  if (data.length < 500) break;
}
mkdirSync("fotos-baixadas", { recursive: true });

let novas = 0, erros = 0;
for (const f of fotos) {
  const quando = new Date(Date.parse(f.criado_em) - 3 * 3600e3).toISOString().slice(0, 19).replace("T", " ").replaceAll(":", "-");
  const nome = f.nome.replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim() || "sem nome";
  const destino = `fotos-baixadas/${quando} ${nome} ${f.id.slice(0, 6)}.jpg`;
  if (existsSync(destino)) continue;
  try {
    const r = await fetch(sb.storage.from("fotos").getPublicUrl(`${f.uid}/${f.id}.jpg`).data.publicUrl);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    writeFileSync(`${destino}.parte`, Buffer.from(await r.arrayBuffer()));
    renameSync(`${destino}.parte`, destino);
    process.stdout.write(`\r${++novas} baixadas`);
  } catch (e) {
    erros++;
    console.error(`\nNão baixou ${destino}: ${e.message}`);
  }
}
console.log(`\n${fotos.length} no mural, ${novas} baixadas agora${erros ? `, ${erros} com erro. Rode de novo para tentar outra vez.` : "."}`);
process.exit(erros ? 1 : 0);
