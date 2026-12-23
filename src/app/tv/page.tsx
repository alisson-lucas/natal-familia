"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodigoErrado, SemCodigo } from "@/componentes/Aviso";
import { Qr } from "@/componentes/Qr";
import { acharMissao, nomeFesta } from "@/lib/festa";
import { useCodigo, useFotos, useOrigem, useUsuario } from "@/lib/hooks";
import type { Foto } from "@/lib/tipos";

const SEGUNDOS = 7;

export default function Tv() {
  const codigo = useCodigo();
  const origem = useOrigem();
  const { usuario, erro: erroLogin } = useUsuario();
  const { fotos, erro } = useFotos(codigo, usuario?.uid, 300);
  const [atual, setAtual] = useState<Foto | null>(null);
  const [telaCheia, setTelaCheia] = useState(false);
  const lista = useRef<Foto[]>([]);
  const vistas = useRef<Set<string> | null>(null);

  // As que chegaram agora passam na frente; depois volta a rodar todas.
  const avancar = useCallback(() => {
    setAtual((a) => {
      const l = lista.current;
      if (!l.length) return null;
      const nova = [...l].reverse().find((f) => !vistas.current?.has(f.id));
      const proxima = nova ?? l[(l.findIndex((f) => f.id === a?.id) + 1) % l.length];
      vistas.current?.add(proxima.id);
      return proxima;
    });
  }, []);

  useEffect(() => {
    if (!fotos) return;
    lista.current = fotos;
    vistas.current ??= new Set(fotos.map((f) => f.id));
    // Primeira foto da festa, ou a que estava na tela foi apagada.
    const t = setTimeout(() => {
      if (!atual || !fotos.some((f) => f.id === atual.id)) avancar();
    });
    return () => clearTimeout(t);
  }, [fotos, atual, avancar]);

  const total = fotos?.length ?? 0;
  useEffect(() => {
    if (!atual) return;
    const t = setInterval(avancar, SEGUNDOS * 1000);
    return () => clearInterval(t);
  }, [atual, avancar]);

  // Impede a tela de apagar.
  useEffect(() => {
    let trava: WakeLockSentinel | undefined;
    const pedir = () => {
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((t) => { trava = t; }, () => {});
    };
    const mudou = () => setTelaCheia(Boolean(document.fullscreenElement));
    pedir();
    document.addEventListener("visibilitychange", pedir);
    document.addEventListener("fullscreenchange", mudou);
    return () => {
      document.removeEventListener("visibilitychange", pedir);
      document.removeEventListener("fullscreenchange", mudou);
      trava?.release().catch(() => {});
    };
  }, []);

  if (codigo === "") return <SemCodigo />;
  if (erro === "permission-denied" || erroLogin) return <CodigoErrado />;
  const link = `${origem}/?f=${codigo}`;
  const missao = acharMissao(atual?.missao);

  return (
    <main className={`papel relative flex h-dvh overflow-hidden ${telaCheia ? "cursor-none" : ""}`}>
      <div className="grid min-w-0 flex-1 place-items-center p-[3vh]">
        {atual ? (
          <figure key={`${atual.id}`} className="surgir flex max-h-full max-w-full flex-col bg-white p-[1.4vh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={atual.url} alt="" onError={() => setTimeout(avancar, 1500)} className="max-h-[80vh] min-h-0 max-w-full object-contain" />
            <figcaption className="flex items-baseline justify-between gap-6 px-1 pt-[1.4vh] text-[3.2vh] leading-tight">
              <span className="font-letreiro text-goiaba-escura">{atual.nome}</span>
              {missao && <span className="text-[2.4vh]">{missao.titulo}</span>}
            </figcaption>
          </figure>
        ) : (
          <p className="bg-white px-10 py-8 font-letreiro text-[6vh] leading-tight text-goiaba">
            {fotos ? "A primeira foto pode ser sua" : "Carregando fotos…"}
          </p>
        )}
      </div>
      <aside className="flex w-[24vw] min-w-52 flex-col justify-between bg-manga p-[2vw]">
        <h1 className="font-letreiro text-[2.9vw] leading-[1.05]">{nomeFesta}</h1>
        <div>
          <Qr texto={link} className="w-full" />
          <p className="mt-[1.5vh] text-[1.6vw] font-bold leading-tight">Aponte a câmera e mande a sua foto</p>
          <p className="mt-1 text-[1.3vw]">{total >= 300 ? "Mais de 300 fotos" : total === 1 ? "1 foto" : `${total} fotos`} até agora</p>
          {!telaCheia && (
            <button onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} className="mt-3 min-h-12 w-full rounded-md bg-folha px-4 font-bold text-white">Tela cheia</button>
          )}
        </div>
      </aside>
    </main>
  );
}
