"use client";
import { useState } from "react";
import { FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { Qr } from "@/componentes/Qr";
import { missoes, nomeFesta } from "@/lib/festa";
import { useCodigo, useOrigem } from "@/lib/hooks";

const escapar = (s: string) => s.replace(/([\\;,":])/g, "\\$1");

function Cartao({ titulo, texto, qr, rodape }: { titulo: string; texto: string; qr: string; rodape: string }) {
  return (
    <article className="flex h-[134mm] break-inside-avoid flex-col overflow-hidden border border-dashed border-folha/50 bg-white">
      <div className="papel flex h-[32mm] items-center p-[5mm]">
        <h2 className="w-fit -rotate-1 rounded-md bg-folha px-[4mm] py-[2mm] font-letreiro text-[7mm] leading-[1.1] text-white">{titulo}</h2>
      </div>
      <div className="flex flex-1 flex-col items-center justify-between px-[5mm] py-[4mm] text-center">
        <p className="text-[4.8mm] leading-snug">{texto}</p>
        <Qr texto={qr} className="size-[68mm]" />
        <p className="text-[5mm] font-bold leading-tight">{rodape}</p>
      </div>
    </article>
  );
}

export default function QrCodes() {
  const codigo = useCodigo();
  const origem = useOrigem();
  const [rede, setRede] = useState("");
  const [senha, setSenha] = useState("");
  if (codigo === "") return <SemCodigo />;
  if (!codigo || !origem) return null;

  const local = /localhost|127\.0\.0\.1/.test(origem);
  const campo = "mt-1 block min-h-12 w-full rounded-md border-2 border-piscina-media bg-white px-3";

  return (
    <>
      <FaixaDemo />
      <main className="mx-auto max-w-[200mm] py-8 print:max-w-none print:py-0">
        <section className="mb-8 px-4 print:hidden">
          <h1 className="font-letreiro text-4xl text-goiaba-escura">Cartões para imprimir</h1>
          <p className="mt-2">Saem quatro por folha A4. Na impressão, ligue a opção de gráficos de segundo plano para sair o papel colorido.</p>
          {local && (
            <p role="alert" className="mt-4 rounded-md bg-manga p-4 font-semibold">
              Não imprima ainda: estes códigos apontam para {origem}, que só abre neste computador. Publique o site e abra esta página no endereço publicado.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="font-semibold">Nome do Wi-Fi<input className={campo} value={rede} onChange={(e) => setRede(e.target.value)} autoComplete="off" /></label>
            <label className="font-semibold">Senha do Wi-Fi<input className={campo} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" /></label>
          </div>
          <p className="mt-2 text-base">Preencha para sair também um cartão do Wi-Fi. A senha não é enviada nem guardada.</p>
          <button onClick={() => window.print()} className="mt-5 min-h-14 rounded-md bg-folha px-6 text-xl font-bold text-white">Imprimir cartões</button>
        </section>
        <div className="grid gap-[3mm] px-4 sm:grid-cols-2 print:grid-cols-2 print:px-0">
          {rede && (
            <Cartao titulo="Wi-Fi da festa" texto="Comece por aqui para enviar mais rápido." rodape={`Rede: ${rede}`}
              qr={`WIFI:T:${senha ? "WPA" : "nopass"};S:${escapar(rede)};${senha ? `P:${escapar(senha)};` : ""};`} />
          )}
          {missoes.map((m) => (
            <Cartao key={m.id} titulo={m.titulo} texto={m.convite} qr={`${origem}/?f=${codigo}&m=${encodeURIComponent(m.id)}`} rodape="Aponte a câmera do celular e envie" />
          ))}
          <Cartao titulo={nomeFesta} texto="Veja as fotos que todo mundo tirou." qr={`${origem}/mural?f=${codigo}`} rodape="Aponte a câmera do celular e veja" />
        </div>
      </main>
    </>
  );
}
