"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CodigoErrado, FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { dados } from "@/lib/dados";
import { envioEncerradoPorData, nomeFesta } from "@/lib/festa";
import { useAberta, useCodigo, useFotos, useGuardado, useUsuario } from "@/lib/hooks";
import { ErroMidia, preparar } from "@/lib/midia";

type Item = {
  id: string; arquivo: File; previa: string | null; nome: string;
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

/** Laço dourado em cima do presente, no fim da fita. */
function Laco({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 84 60" className={className} aria-hidden>
      <path d="M38 28L28 56l7-4 5 6 2-28zM46 28l10 28-7-4-5 6-2-28z" fill="#d4a43a" />
      <path d="M42 26C30 8 6 4 6 20s22 14 36 6zM42 26C54 8 78 4 78 20S56 34 42 26z" fill="#e9b949" />
      <path d="M42 26C32 16 16 13 14 21s16 9 28 5zM42 26c10-10 26-13 28-5s-16 9-28 5z" fill="#c8962c" />
      <rect x="34" y="19" width="16" height="15" rx="5" fill="#f2cd6a" stroke="#a9801f" strokeWidth="1.5" />
    </svg>
  );
}

export default function Enviar() {
  const codigo = useCodigo();
  const { usuario, erro: erroLogin } = useUsuario();
  const aberta = useAberta(codigo, usuario) && !envioEncerradoPorData();
  const { fotos, erro } = useFotos(codigo, usuario?.uid, 6);
  const [nome, setNome] = useGuardado("natal:nome");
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
          { codigo, uid: usuario.uid, nome: item.nome, midia },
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
      id: crypto.randomUUID(), arquivo, nome: (nome ?? "").trim(),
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
          <div className="absolute inset-y-0 right-10 w-9 bg-dourado" />
          <div className="absolute inset-x-0 bottom-20 h-9 bg-dourado" />
          <Laco className="absolute -top-1 right-4 w-21" />
          <h1 className="relative w-fit max-w-[min(19rem,calc(100%-5.5rem))] -rotate-2 rounded-md bg-pinheiro px-4 py-3 font-letreiro text-[2.5rem] leading-[1.05] text-white">
            {nomeFesta}
          </h1>
          <div className="relative mt-7 rounded-md rounded-l-[2.5rem] bg-neve text-pinheiro py-4 pl-14 pr-5 shadow-[0_6px_0_var(--color-vermelho-escuro)]">
            <span className="absolute left-5 top-1/2 size-5 -translate-y-1/2 rounded-full bg-vermelho" />
            <label htmlFor="nome" className="block font-semibold">Fotos de</label>
            <input
              id="nome" ref={campoNome} value={nome ?? ""} maxLength={40} autoComplete="given-name" placeholder="seu nome"
              onChange={(e) => { setNome(e.target.value); setFaltaNome(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              aria-invalid={faltaNome} aria-describedby={faltaNome ? "falta-nome" : undefined}
              className="w-full border-b-2 border-neve-media bg-transparent py-1 text-2xl font-bold outline-none placeholder:font-normal placeholder:text-pinheiro/60 focus:border-vermelho"
            />
            {faltaNome && <p id="falta-nome" role="alert" className="mt-2 font-semibold text-vermelho-escuro">Escreva seu nome antes de enviar.</p>}
          </div>
        </header>
        <div className="pisca -mt-1" aria-hidden />

        <div className="px-5">
          {aberta ? (
            <div className="mt-6 grid gap-3">
              <button onClick={() => abrir(galeria)} className="min-h-16 rounded-md bg-vermelho px-5 text-xl font-bold text-white shadow-[0_5px_0_var(--color-vermelho-escuro)] active:translate-y-1 active:shadow-none">
                Escolher da galeria
              </button>
              <button onClick={() => abrir(camera)} className="min-h-16 rounded-md bg-dourado text-pinheiro px-5 text-xl font-bold shadow-[0_5px_0_#a9801f] active:translate-y-1 active:shadow-none">
                Tirar foto agora
              </button>
              <p className="text-base">Pode escolher várias de uma vez.</p>
              <input ref={galeria} type="file" accept="image/*" multiple hidden onChange={receber} data-testid="galeria" />
              <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={receber} />
            </div>
          ) : (
            <p className="mt-6 rounded-md bg-neve text-pinheiro p-5 font-semibold">Os envios foram encerrados. As fotos continuam no mural.</p>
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
                  <li key={i.id} className="flex items-center gap-3 rounded-md bg-neve text-pinheiro p-2">
                    {i.previa
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={i.previa} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="size-14 rounded-sm object-cover" />
                      : <span className="grid size-14 place-items-center rounded-sm bg-neve text-sm font-semibold">Arquivo</span>}
                    <div className="min-w-0 flex-1 text-base">
                      {i.estado === "erro" ? <p>{i.erro}</p>
                        : i.estado === "pronto" ? <p className="font-semibold">Enviada</p>
                        : <progress value={i.progresso} className="h-3 w-full accent-vermelho" aria-label="Progresso do envio" />}
                    </div>
                    {i.tentar && i.estado === "erro" && (
                      <button onClick={() => mudar(i.id, { estado: "espera" })} className="min-h-12 px-3 font-bold underline">Tentar de novo</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link href="/mural" className="mt-8 block rounded-md bg-neve text-pinheiro p-4">
            <span className="text-xl font-bold underline decoration-dourado decoration-4 underline-offset-4">Ver as fotos de todo mundo</span>
            {fotos && fotos.length > 0 && (
              <span className="mt-3 grid grid-cols-3 gap-1.5">
                {fotos.slice(0, 6).map((f) => f.mini
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img key={f.id} src={f.mini} alt={`Enviada por ${f.nome}`} className="aspect-square w-full rounded-sm object-cover" />
                  : <span key={f.id} className="grid aspect-square place-items-center rounded-sm bg-neve text-base">{f.nome}</span>)}
              </span>
            )}
          </Link>
        </div>
      </main>
    </>
  );
}
