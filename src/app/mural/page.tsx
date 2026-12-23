"use client";
import Link from "next/link";
import { useState } from "react";
import { CodigoErrado, FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { Visor } from "@/componentes/Visor";
import { dados } from "@/lib/dados";
import { missoes, nomeFesta } from "@/lib/festa";
import { useCodigo, useFotos, useUsuario } from "@/lib/hooks";

const PAGINA = 48;

export default function Mural() {
  const codigo = useCodigo();
  const { usuario, erro: erroLogin } = useUsuario();
  const [missao, setMissao] = useState("");
  const [limite, setLimite] = useState(PAGINA);
  const [aberta, setAberta] = useState<string | null>(null);
  const { fotos, erro } = useFotos(codigo, usuario?.uid, limite, missao || undefined);

  if (codigo === "") return <SemCodigo />;
  if (erro === "permission-denied" || erroLogin) return <CodigoErrado />;

  // Colunas preenchidas em ordem, para as novas aparecerem sempre no topo.
  const colunas = (n: number) => {
    const c = Array.from({ length: n }, () => ({ alto: 0, fotos: [] as NonNullable<typeof fotos> }));
    for (const f of fotos ?? []) {
      const menor = c.reduce((a, b) => (b.alto < a.alto ? b : a));
      menor.fotos.push(f);
      menor.alto += f.altura / f.largura;
    }
    return c;
  };

  const grade = (n: number, classe: string) => (
    <div className={`${classe} gap-2`}>
      {colunas(n).map((c, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col gap-2">
          {c.fotos.map((f) => (
            <button key={f.id} onClick={() => setAberta(f.id)} className="relative block w-full overflow-hidden rounded-sm bg-piscina-media" style={{ aspectRatio: `${f.largura}/${f.altura}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.mini ?? f.url} alt={`Foto de ${f.nome}`} loading="lazy" className="size-full object-cover" />
              <span className="absolute bottom-0 left-0 max-w-full truncate rounded-tr-md bg-white px-2 py-0.5 text-base font-semibold">
                {f.nome}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );

  const filtro = (id: string, texto: string) => (
    <button
      key={id} aria-pressed={missao === id} onClick={() => { setMissao(id); setLimite(PAGINA); }}
      className="min-h-12 shrink-0 rounded-md bg-white px-4 font-semibold aria-pressed:bg-folha aria-pressed:text-white"
    >{texto}</button>
  );

  return (
    <>
      <FaixaDemo />
      <header className="papel px-4 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <h1 className="-rotate-1 rounded-md bg-folha px-4 py-2 font-letreiro text-3xl text-white sm:text-4xl">{nomeFesta}</h1>
          <Link href="/" className="grid min-h-12 place-items-center rounded-md bg-manga px-5 font-bold">Enviar fotos</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-3 pb-12">
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 py-4">
          {filtro("", "Todas")}
          {missoes.map((m) => filtro(m.id, m.titulo))}
        </div>
        {erro ? <p className="rounded-md bg-white p-5">O mural não carregou. Confira a internet e recarregue a página.</p>
          : !fotos ? <p className="py-10 text-center">Carregando fotos…</p>
          : fotos.length === 0 ? (
            <p className="rounded-md bg-white p-6 text-xl">
              Nenhuma foto aqui ainda. <Link href="/" className="font-bold underline">Envie a primeira</Link>
            </p>
          ) : <>{grade(2, "flex sm:hidden")}{grade(4, "hidden sm:flex")}</>}
        {fotos && fotos.length >= limite && (
          <button onClick={() => setLimite((l) => l + PAGINA)} className="mx-auto mt-6 block min-h-14 rounded-md bg-folha px-6 font-bold text-white">Mostrar mais fotos</button>
        )}
      </main>
      {aberta && fotos && codigo && (
        <Visor
          fotos={fotos} id={aberta} irPara={setAberta} fechar={() => setAberta(null)}
          podeApagar={(f) => Boolean(usuario && (usuario.admin || usuario.uid === f.uid))}
          apagar={async (f) => { await dados.apagar(codigo, f); setAberta(null); }}
        />
      )}
    </>
  );
}
