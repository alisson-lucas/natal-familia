"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { dados } from "./dados";
import type { Foto, Usuario } from "./tipos";

const memoria = new Map<string, string>();
const ouvintes = new Set<() => void>();
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };

function ler(chave: string) {
  try { return localStorage.getItem(chave) ?? memoria.get(chave) ?? ""; } catch { return memoria.get(chave) ?? ""; }
}
function guardar(chave: string, valor: string) {
  memoria.set(chave, valor);
  try { localStorage.setItem(chave, valor); } catch { /* navegação privada: fica só na memória */ }
}

/** Valor lembrado neste celular. É undefined enquanto a página carrega. */
export function useGuardado(chave: string) {
  const valor = useSyncExternalStore(assinar, () => ler(chave), () => undefined);
  const mudar = useCallback((v: string) => { guardar(chave, v); ouvintes.forEach((f) => f()); }, [chave]);
  return [valor, mudar] as const;
}

const naUrl = (nome: string) => new URLSearchParams(window.location.search).get(nome) ?? "";

/** Código da festa: vem do QR code e fica lembrado. "" = a pessoa entrou sem QR. */
export function useCodigo() {
  return useSyncExternalStore(assinar, () => {
    const c = naUrl("f");
    if (/^[a-zA-Z0-9]{12,60}$/.test(c)) {
      if (ler("natal:codigo") !== c) guardar("natal:codigo", c);
      return c;
    }
    return ler("natal:codigo") || (dados.demo ? "demonstracao1" : "");
  }, () => undefined);
}

export function useMissaoDaUrl() {
  return useSyncExternalStore(assinar, () => naUrl("m"), () => "");
}

export function useOrigem() {
  return useSyncExternalStore(assinar, () => window.location.origin, () => "");
}

export function useUsuario() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => dados.ouvirUsuario((u) => { setUsuario(u); setErro(false); }, () => setErro(true)), []);
  return { usuario, erro };
}

export function useAberta(codigo: string | undefined, usuario: Usuario | null) {
  const [aberta, setAberta] = useState(true);
  const uid = usuario?.uid;
  useEffect(() => (codigo && uid ? dados.ouvirAberta(codigo, setAberta) : undefined), [codigo, uid]);
  return aberta;
}

export function useFotos(codigo: string | undefined, uid: string | undefined, limite: number, missao?: string) {
  const [estado, setEstado] = useState<{ chave: string; fotos: Foto[]; erro: string | null }>();
  const chave = `${codigo}/${missao ?? ""}`;
  useEffect(() => {
    if (!codigo || !uid) return;
    return dados.ouvirFotos(
      { codigo, missao, limite },
      (fotos) => setEstado({ chave, fotos, erro: null }),
      (e) => setEstado({ chave, fotos: [], erro: (e as { code?: string })?.code ?? "desconhecido" }),
    );
  }, [codigo, uid, limite, missao, chave]);
  const atual = estado?.chave === chave ? estado : undefined;
  return { fotos: atual?.fotos, erro: atual?.erro ?? null };
}
