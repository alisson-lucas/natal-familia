"use client";
import { useEffect, useRef, useState } from "react";
import { acharMissao } from "@/lib/festa";
import type { Foto } from "@/lib/tipos";

export function Visor({ fotos, id, irPara, fechar, podeApagar, apagar }: {
  fotos: Foto[]; id: string; irPara: (id: string) => void; fechar: () => void;
  podeApagar: (f: Foto) => boolean; apagar: (f: Foto) => Promise<void>;
}) {
  const janela = useRef<HTMLDialogElement>(null);
  const toque = useRef<number | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  const pos = fotos.findIndex((f) => f.id === id);
  const foto = fotos[pos];

  useEffect(() => { janela.current?.showModal(); }, []);
  if (!foto) return null;

  const mover = (d: number) => { const f = fotos[pos + d]; if (f) { setConfirmar(null); setFalhou(false); irPara(f.id); } };
  const missao = acharMissao(foto.missao);
  const botao = "min-h-12 rounded-md px-4 font-bold";

  return (
    <dialog
      ref={janela} onClose={fechar} aria-label={`Foto de ${foto.nome}`}
      onKeyDown={(e) => { if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-folha text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 p-3">
          <div className="flex gap-2">
            <button className={`${botao} bg-white/15 disabled:opacity-40`} disabled={pos === 0} onClick={() => mover(-1)}>Anterior</button>
            <button className={`${botao} bg-white/15 disabled:opacity-40`} disabled={pos === fotos.length - 1} onClick={() => mover(1)}>Próxima</button>
          </div>
          <button className={`${botao} bg-white/15`} onClick={() => janela.current?.close()}>Fechar</button>
        </div>
        <div
          className="min-h-0 flex-1 px-2"
          onTouchStart={(e) => { toque.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
          onTouchEnd={(e) => {
            if (toque.current === null) return;
            const d = e.changedTouches[0].clientX - toque.current;
            if (Math.abs(d) > 60) mover(d < 0 ? 1 : -1);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={foto.id} src={foto.url} alt={`Foto de ${foto.nome}`} className="size-full min-h-0 object-contain" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-xl font-bold">{foto.nome}</p>
            <p className="text-base">
              {missao ? `${missao.titulo}, ` : ""}
              {foto.criadoEm.toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <div className="flex gap-2">
            {podeApagar(foto) && (confirmar === foto.id
              ? <button className={`${botao} bg-goiaba`} onClick={() => apagar(foto).catch(() => setFalhou(true))}>Apagar para todos</button>
              : <button className={`${botao} bg-white/15`} onClick={() => setConfirmar(foto.id)}>Apagar</button>)}
            <a href={foto.baixar} download className={`${botao} grid place-items-center bg-manga text-folha`}>Baixar</a>
          </div>
          {falhou && <p role="alert" className="w-full">Não foi apagada. Confira a internet e tente de novo.</p>}
        </div>
      </div>
    </dialog>
  );
}
