"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CodigoErrado, FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { dados } from "@/lib/dados";
import { acharMissao, envioEncerradoPorData, missoes, nomeFesta } from "@/lib/festa";
import { useAberta, useCodigo, useFotos, useGuardado, useMissaoDaUrl, useUsuario } from "@/lib/hooks";
import { ErroMidia, preparar } from "@/lib/midia";

type Item = {
  id: string; arquivo: File; previa: string | null; nome: string; missao: string;
  estado: "espera" | "enviando" | "pronto" | "erro"; progresso: number; erro?: string; tentar?: boolean;
};

/** Diz à pessoa o que deu errado. O detalhe no fim ajuda a descobrir a causa quando ela conta. */
function explicar(e: unknown) {
  const { message = "", code = "", statusCode = "", status = "" } =
    (e ?? {}) as { message?: string; code?: string; statusCode?: string | number; status?: string | number };
  const texto = `${message} ${code} ${statusCode} ${status}`.toLowerCase();
  if (typeof navigator !== "undefined" && !navigator.onLine) return "Sem internet. Conecte no Wi-Fi e tente de novo.";
  if (/failed to fetch|networkerror|load failed/.test(texto)) return "A conexão caiu no meio do envio. Tente de novo.";
  if (/413|too large|exceeded the maximum/.test(texto)) return "Esta foto é grande demais. Tire um print dela e envie o print.";
  if (/permission-denied|row-level security|unauthorized|403|42501/.test(texto)) {
    return "O envio foi recusado. Abra de novo o link do QR code e tente outra vez.";
  }
  const detalhe = (code || statusCode || message || String(e)).toString().slice(0, 60);
  return `Não foi enviada (${detalhe}). Tente de novo.`;
}

export default function Enviar() {
  const codigo = useCodigo();
  const { usuario, erro: erroLogin } = useUsuario();
  const aberta = useAberta(codigo, usuario) && !envioEncerradoPorData();
  const { fotos, erro } = useFotos(codigo, usuario?.uid, 6);
  const [nome, setNome] = useGuardado("natal:nome");
  const missaoUrl = useMissaoDaUrl();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const missao = acharMissao(escolhida ?? missaoUrl);
  const [itens, setItens] = useState<Item[]>([]);
  const [faltaNome, setFaltaNome] = useState(false);
  const campoNome = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);

  const mudar = (id: string, m: Partial<Item>) =>
    setItens((l) => l.map((i) => (i.id === id ? { ...i, ...m } : i)));

  // Envia um por vez: mais estável no Wi-Fi cheio e na memória do celular.
  useEffect(() => {
    const item = itens.find((i) => i.estado === "espera");
    if (ocupado.current || !item || !codigo || !usuario) return;
    ocupado.current = true;
    (async () => {
      mudar(item.id, { estado: "enviando", progresso: 0, erro: undefined });
      try {
        const midia = await preparar(item.arquivo);
        await dados.enviar(
          { codigo, uid: usuario.uid, nome: item.nome, missao: item.missao, midia },
          (progresso) => mudar(item.id, { progresso }),
        );
        ocupado.current = false;
        mudar(item.id, { estado: "pronto", progresso: 1 });
      } catch (e) {
        ocupado.current = false;
        const previsto = e instanceof ErroMidia;
        if (!previsto) console.error(e);
        mudar(item.id, { estado: "erro", tentar: !previsto, erro: previsto ? e.message : explicar(e) });
      }
    })();
  }, [itens, codigo, usuario]);

  const pendentes = itens.filter((i) => i.estado === "espera" || i.estado === "enviando").length;
  useEffect(() => {
    if (!pendentes) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [pendentes]);

  function abrir(campo: React.RefObject<HTMLInputElement | null>) {
    if (!nome?.trim()) {
      setFaltaNome(true);
      campoNome.current?.focus();
      return;
    }
    campo.current?.click();
  }

  function receber(e: React.ChangeEvent<HTMLInputElement>) {
    const novos = Array.from(e.target.files ?? []).map((arquivo): Item => ({
      id: crypto.randomUUID(), arquivo, nome: (nome ?? "").trim(), missao: missao?.id ?? "",
      previa: arquivo.type.startsWith("image/") ? URL.createObjectURL(arquivo) : null,
      estado: "espera", progresso: 0,
    }));
    e.target.value = "";
    setItens((l) => [...novos, ...l]);
  }

  if (codigo === "") return <SemCodigo />;
  if (erro === "permission-denied" || erroLogin) return <CodigoErrado />;

  const prontas = itens.filter((i) => i.estado === "pronto").length;

  return (
    <>
      <FaixaDemo />
      <main className="mx-auto min-h-dvh max-w-lg pb-12">
        {/* O presente: papel, fita e etiqueta */}
        <header className="papel relative overflow-hidden px-5 pb-10 pt-8">
          <div className="absolute inset-y-0 right-10 w-9 bg-manga" />
          <div className="absolute inset-x-0 bottom-20 h-9 bg-manga" />
          <h1 className="relative w-fit max-w-[19rem] -rotate-2 rounded-md bg-folha px-4 py-3 font-letreiro text-[2.5rem] leading-[1.05] text-white">
            {nomeFesta}
          </h1>
          <div className="relative mt-7 rounded-md rounded-l-[2.5rem] bg-white py-4 pl-14 pr-5 shadow-[0_6px_0_var(--color-goiaba-escura)]">
            <span className="absolute left-5 top-1/2 size-5 -translate-y-1/2 rounded-full bg-goiaba" />
            <label htmlFor="nome" className="block font-semibold">Fotos de</label>
            <input
              id="nome" ref={campoNome} value={nome ?? ""} maxLength={40} autoComplete="given-name" placeholder="seu nome"
              onChange={(e) => { setNome(e.target.value); setFaltaNome(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              aria-invalid={faltaNome} aria-describedby={faltaNome ? "falta-nome" : undefined}
              className="w-full border-b-2 border-piscina-media bg-transparent py-1 text-2xl font-bold outline-none placeholder:font-normal placeholder:text-folha/60 focus:border-goiaba"
            />
            {faltaNome && <p id="falta-nome" role="alert" className="mt-2 font-semibold text-goiaba-escura">Escreva seu nome antes de enviar.</p>}
          </div>
        </header>

        <div className="px-5">
          {missao && (
            <section className="mt-7">
              <h2 className="font-letreiro text-3xl leading-tight text-goiaba-escura">{missao.titulo}</h2>
              <p className="mt-1">{missao.convite}</p>
            </section>
          )}

          {aberta ? (
            <div className="mt-6 grid gap-3">
              <button onClick={() => abrir(galeria)} className="min-h-16 rounded-md bg-folha px-5 text-xl font-bold text-white active:translate-y-0.5">
                Escolher da galeria
              </button>
              <button onClick={() => abrir(camera)} className="min-h-16 rounded-md bg-manga px-5 text-xl font-bold active:translate-y-0.5">
                Tirar foto agora
              </button>
              <p className="text-base">Pode escolher várias de uma vez.</p>
              <input ref={galeria} type="file" accept="image/*" multiple hidden onChange={receber} data-testid="galeria" />
              <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={receber} />
            </div>
          ) : (
            <p className="mt-6 rounded-md bg-white p-5 font-semibold">Os envios foram encerrados. As fotos continuam no mural.</p>
          )}

          {itens.length > 0 && (
            <section className="mt-7" aria-live="polite">
              <h2 className="text-xl font-bold">
                {pendentes
                  ? `Enviando, ${pendentes === 1 ? "falta 1" : `faltam ${pendentes}`}. Deixe esta tela aberta.`
                  : prontas === 1 ? "1 enviada. Já está no mural." : prontas ? `${prontas} enviadas. Já estão no mural.` : "Nenhuma foi enviada."}
              </h2>
              <ul className="mt-3 grid gap-2">
                {itens.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 rounded-md bg-white p-2">
                    {i.previa
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={i.previa} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="size-14 rounded-sm object-cover" />
                      : <span className="grid size-14 place-items-center rounded-sm bg-piscina text-sm font-semibold">Arquivo</span>}
                    <div className="min-w-0 flex-1 text-base">
                      {i.estado === "erro" ? <p>{i.erro}</p>
                        : i.estado === "pronto" ? <p className="font-semibold">Enviada</p>
                        : <progress value={i.progresso} className="h-3 w-full accent-goiaba" aria-label="Progresso do envio" />}
                    </div>
                    {i.tentar && i.estado === "erro" && (
                      <button onClick={() => mudar(i.id, { estado: "espera" })} className="min-h-12 px-3 font-bold underline">Tentar de novo</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link href="/mural" className="mt-8 block rounded-md bg-white p-4">
            <span className="text-xl font-bold underline decoration-manga decoration-4 underline-offset-4">Ver as fotos de todo mundo</span>
            {fotos && fotos.length > 0 && (
              <span className="mt-3 grid grid-cols-3 gap-1.5">
                {fotos.slice(0, 6).map((f) => f.mini
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img key={f.id} src={f.mini} alt={`Enviada por ${f.nome}`} className="aspect-square w-full rounded-sm object-cover" />
                  : <span key={f.id} className="grid aspect-square place-items-center rounded-sm bg-piscina text-base">{f.nome}</span>)}
              </span>
            )}
          </Link>

          {aberta && (
            <section className="mt-8">
              <h2 className="text-xl font-bold">Escolha uma missão</h2>
              <ul className="mt-2 divide-y-2 divide-piscina-media">
                {missoes.filter((m) => m.id !== missao?.id).map((m) => (
                  <li key={m.id}>
                    <button onClick={() => { setEscolhida(m.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex min-h-14 w-full items-baseline justify-between gap-3 py-3 text-left">
                      <span className="font-semibold">{m.titulo}</span>
                      <span className="shrink-0 text-base">{m.local}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
