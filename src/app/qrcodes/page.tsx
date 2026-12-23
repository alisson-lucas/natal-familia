"use client";
import { useState } from "react";
import { FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { Qr } from "@/componentes/Qr";
import { nomeFesta } from "@/lib/festa";
import { useCodigo, useOrigem } from "@/lib/hooks";

const escapar = (s: string) => s.replace(/([\\;,":])/g, "\\$1");

/** 3 colunas × 3 linhas de 60 × 88 mm cabem na área útil da A4 (190 × 277 mm). */
const POR_FOLHA = 9;

function Cartao({ titulo, texto, qr, rodape }: { titulo: string; texto: string; qr: string; rodape: string }) {
  return (
    <article className="flex h-[88mm] w-[60mm] break-inside-avoid flex-col overflow-hidden border border-dashed border-pinheiro/50 bg-neve text-pinheiro">
      <div className="papel flex h-[19mm] shrink-0 items-center px-[3mm]">
        <h2 className="w-fit -rotate-1 rounded-md bg-pinheiro px-[2.5mm] py-[1.2mm] font-letreiro text-[4.4mm] leading-[1.1] text-white">{titulo}</h2>
      </div>
      <div className="flex flex-1 flex-col items-center justify-between px-[3mm] py-[2.5mm] text-center">
        <p className="text-[3.3mm] leading-snug">{texto}</p>
        <Qr texto={qr} className="size-[46mm]" />
        <p className="break-words text-[3.4mm] font-bold leading-tight">{rodape}</p>
      </div>
    </article>
  );
}

export default function QrCodes() {
  const codigo = useCodigo();
  const origem = useOrigem();
  const [rede, setRede] = useState("");
  const [senha, setSenha] = useState("");
  const [envio, setEnvio] = useState(6);
  const [mural, setMural] = useState(2);
  const [wifi, setWifi] = useState(1);
  if (codigo === "") return <SemCodigo />;
  if (!codigo || !origem) return null;

  const local = /localhost|127\.0\.0\.1/.test(origem);
  const campo = "mt-1 block min-h-12 w-full rounded-md border-2 border-neve-media bg-neve text-pinheiro px-3";
  const copias = (n: number) => Array.from({ length: n }, (_, i) => i);
  const qtdWifi = rede ? wifi : 0;
  const total = envio + mural + qtdWifi;
  const folhas = Math.ceil(total / POR_FOLHA);
  const sobra = folhas * POR_FOLHA - total;
  const quantidade = (rotulo: string, valor: number, mudar: (n: number) => void) => (
    <label className="font-semibold">{rotulo}
      <input
        type="number" min={0} max={40} inputMode="numeric" className={campo} value={valor}
        onChange={(e) => mudar(Math.min(40, Math.max(0, Math.floor(Number(e.target.value) || 0))))}
      />
    </label>
  );

  return (
    <>
      <FaixaDemo />
      <main className="mx-auto max-w-[200mm] py-8 print:max-w-none print:py-0">
        <section className="mb-8 px-4 print:hidden">
          <h1 className="font-letreiro text-4xl text-dourado">Cartões para imprimir</h1>
          <p className="mt-2">Cabem nove cartões por folha A4. Na impressão, ligue a opção de gráficos de segundo plano para sair o papel colorido.</p>
          {local && (
            <p role="alert" className="mt-4 rounded-md bg-dourado text-pinheiro p-4 font-semibold">
              Não imprima ainda: estes códigos apontam para {origem}, que só abre neste computador. Publique o site e abra esta página no endereço publicado.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="font-semibold">Nome do Wi-Fi<input className={campo} value={rede} onChange={(e) => setRede(e.target.value)} autoComplete="off" /></label>
            <label className="font-semibold">Senha do Wi-Fi<input className={campo} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" /></label>
          </div>
          <p className="mt-2 text-base">Preencha para sair também cartões do Wi-Fi. A senha não é enviada nem guardada.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {quantidade("Cartões para enviar fotos", envio, setEnvio)}
            {quantidade("Cartões do mural", mural, setMural)}
            {rede && quantidade("Cartões do Wi-Fi", wifi, setWifi)}
          </div>
          <p className="mt-2 text-base font-semibold">
            {total === 0 ? "Escolha quantos cartões quer imprimir."
              : `${total} ${total === 1 ? "cartão" : "cartões"} em ${folhas} ${folhas === 1 ? "folha" : "folhas"}.${sobra ? ` Ainda ${sobra === 1 ? "cabe 1" : `cabem ${sobra}`} na última folha.` : ""}`}
          </p>
          <button onClick={() => window.print()} className="mt-5 min-h-14 rounded-md bg-vermelho px-6 text-xl font-bold text-white">Imprimir cartões</button>
        </section>
        <div className="overflow-x-auto px-4 print:overflow-visible print:px-0">
          <div className="mx-auto grid w-fit grid-cols-[repeat(3,60mm)] gap-[3mm]">
            {copias(qtdWifi).map((i) => (
              <Cartao key={`w${i}`} titulo="Wi-Fi da festa" texto="Comece por aqui para enviar mais rápido." rodape={`Rede: ${rede}`}
                qr={`WIFI:T:${senha ? "WPA" : "nopass"};S:${escapar(rede)};${senha ? `P:${escapar(senha)};` : ""};`} />
            ))}
            {copias(envio).map((i) => (
              <Cartao key={`e${i}`} titulo="Envie suas fotos" texto="Mande as fotos que você tirar e elas aparecem no mural." qr={`${origem}/?f=${codigo}`} rodape="Aponte a câmera do celular e envie" />
            ))}
            {copias(mural).map((i) => (
              <Cartao key={`m${i}`} titulo={nomeFesta} texto="Veja as fotos que todo mundo tirou." qr={`${origem}/mural?f=${codigo}`} rodape="Aponte a câmera do celular e veja" />
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
