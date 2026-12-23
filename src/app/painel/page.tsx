"use client";
import Link from "next/link";
import { useState } from "react";
import { FaixaDemo, SemCodigo } from "@/componentes/Aviso";
import { dados } from "@/lib/dados";
import { useAberta, useCodigo, useUsuario } from "@/lib/hooks";

export default function Painel() {
  const codigo = useCodigo();
  const { usuario } = useUsuario();
  const aberta = useAberta(codigo, usuario);
  const [erro, setErro] = useState("");
  if (codigo === "") return <SemCodigo />;

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErro("");
    await dados.entrar(String(f.get("email")), String(f.get("senha"))).catch(() => setErro("E-mail ou senha não conferem."));
  }

  const campo = "mt-1 block min-h-12 w-full rounded-md border-2 border-neve-media bg-neve text-pinheiro px-3";
  return (
    <>
      <FaixaDemo />
      <main className="mx-auto max-w-md px-5 py-10">
        <h1 className="font-letreiro text-4xl text-dourado">Painel da festa</h1>
        {!usuario ? <p className="mt-4">Carregando…</p> : !usuario.admin ? (
          <form onSubmit={entrar} className="mt-6 grid gap-4">
            <label className="font-semibold">E-mail<input name="email" type="email" required autoComplete="username" className={campo} /></label>
            <label className="font-semibold">Senha<input name="senha" type="password" required autoComplete="current-password" className={campo} /></label>
            {erro && <p role="alert" className="font-semibold text-vermelho-claro">{erro}</p>}
            <button className="min-h-14 rounded-md bg-vermelho font-bold text-white">Entrar</button>
          </form>
        ) : (
          <div className="mt-6 grid gap-6">
            <section className="rounded-md bg-neve text-pinheiro p-5">
              <h2 className="text-xl font-bold">{aberta ? "Os envios estão abertos" : "Os envios estão encerrados"}</h2>
              <button
                onClick={() => { setErro(""); dados.definirAberta(codigo!, !aberta).catch(() => setErro("Não mudou. Confira se este e-mail é o EMAIL_ADMIN do projeto.")); }}
                className="mt-3 min-h-12 rounded-md bg-dourado text-pinheiro px-5 font-bold"
              >{aberta ? "Encerrar envios" : "Abrir envios"}</button>
              {erro && <p role="alert" className="mt-3 font-semibold text-vermelho-escuro">{erro}</p>}
            </section>
            <p>Para tirar uma foto do mural, abra a foto e toque em Apagar. Neste aparelho você pode apagar a de qualquer pessoa.</p>
            <nav className="grid gap-3 font-bold underline">
              <Link href="/mural">Abrir o mural</Link>
              <Link href="/tv">Abrir o modo TV</Link>
              <Link href="/qrcodes">Imprimir os QR codes</Link>
            </nav>
            <button onClick={() => dados.sair()} className="min-h-12 justify-self-start font-bold underline">Sair do painel</button>
          </div>
        )}
      </main>
    </>
  );
}
