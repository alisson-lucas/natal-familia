import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Dados, Foto, Usuario } from "./tipos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configurado = Boolean(url && chave);

let cliente: SupabaseClient | undefined;
const sb = () => (cliente ??= createClient(url!, chave!));
const arquivos = () => sb().storage.from("fotos");

/** Mesmo com a conexão ao vivo caída, a tela se atualiza neste intervalo. */
const RECARGA = 30_000;

type Linha = {
  id: string; uid: string; nome: string; tem_mini: boolean;
  largura: number; altura: number; criado_em: string;
};

function paraFoto(l: Linha): Foto {
  const base = `${l.uid}/${l.id}`;
  const endereco = (caminho: string) => arquivos().getPublicUrl(caminho).data.publicUrl;
  return {
    id: l.id, uid: l.uid, nome: l.nome, largura: l.largura, altura: l.altura,
    criadoEm: new Date(l.criado_em),
    url: endereco(`${base}.jpg`),
    mini: l.tem_mini ? endereco(`${base}_mini.jpg`) : null,
    baixar: arquivos().getPublicUrl(`${base}.jpg`, { download: `natal-${l.id.slice(0, 8)}.jpg` }).data.publicUrl,
  };
}

/**
 * Envia os bytes crus, e não o Blob: com Blob a biblioteca monta um FormData e ignora o
 * contentType, caminho que falhava no Safari do iPhone. Tenta de novo uma vez se a conexão cair.
 */
async function subir(caminho: string, blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const opcoes = { contentType: "image/jpeg", cacheControl: "31536000" };
  let r = await arquivos().upload(caminho, bytes, opcoes);
  if (r.error && r.error.name === "StorageUnknownError") {
    await new Promise((ok) => setTimeout(ok, 1500));
    r = await arquivos().upload(caminho, bytes, opcoes);
    // A primeira tentativa pode ter chegado ao servidor antes de a resposta se perder.
    if (r.error && (r.error as { statusCode?: string }).statusCode === "409") return { error: null };
  }
  return r;
}

// Cada celular apresenta o código uma vez por visita.
const entradas = new Map<string, Promise<void>>();
async function entrarNaFesta(codigo: string) {
  const { data } = await sb().auth.getSession();
  const id = `${data.session?.user.id}/${codigo}`;
  let entrada = entradas.get(id);
  if (!entrada) {
    entrada = (async () => {
      const r = await sb().rpc("entrar_na_festa", { codigo_festa: codigo });
      if (r.error) throw r.error;
      if (r.data !== true) throw { code: "permission-denied" };
    })();
    entradas.set(id, entrada);
    entrada.catch(() => entradas.delete(id));
  }
  return entrada;
}

/** Busca agora, a cada mudança na tabela, ao voltar para a tela e de tempos em tempos. */
function acompanhar(codigo: string, tabela: string, buscar: () => Promise<void>, erro: (e: unknown) => void) {
  let ativo = true;
  let carregou = false;
  let espera: ReturnType<typeof setTimeout> | undefined;

  const atualizar = async () => {
    try {
      await entrarNaFesta(codigo);
      if (!ativo) return;
      await buscar();
      carregou = true;
    } catch (e) {
      // Uma queda da internet não apaga o que já está na tela.
      if (ativo && !carregou) erro(e);
    }
  };
  // Junta várias mudanças seguidas numa busca só.
  const agendar = () => {
    clearTimeout(espera);
    espera = setTimeout(atualizar, 400);
  };
  const voltou = () => { if (document.visibilityState === "visible") agendar(); };

  const canal = sb().channel(`${tabela}-${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "*", schema: "public", table: tabela }, agendar);
  atualizar().then(() => {
    if (ativo) canal.subscribe((estado) => { if (estado === "SUBSCRIBED") agendar(); });
  });
  const relogio = setInterval(voltou, RECARGA);
  document.addEventListener("visibilitychange", voltou);

  return () => {
    ativo = false;
    clearTimeout(espera);
    clearInterval(relogio);
    document.removeEventListener("visibilitychange", voltou);
    sb().removeChannel(canal);
  };
}

let entrandoSemLogin: Promise<unknown> | null = null;

export const dadosSupabase: Dados = {
  demo: false,

  ouvirUsuario(cb, erro) {
    let ativo = true;
    let nova: ReturnType<typeof setTimeout> | undefined;
    const semLogin = async () => {
      entrandoSemLogin ??= sb().auth.signInAnonymously()
        .then(({ error }) => { if (error) throw error; })
        .finally(() => { entrandoSemLogin = null; });
      try {
        await entrandoSemLogin;
      } catch (e) {
        if (!ativo) return;
        erro(e);
        nova = setTimeout(semLogin, 15_000);
      }
    };
    const { data } = sb().auth.onAuthStateChange((_evento, sessao) => {
      // Fora do callback: chamar o Supabase aqui dentro trava a biblioteca.
      setTimeout(() => {
        if (!ativo) return;
        if (sessao) cb({ uid: sessao.user.id, admin: !sessao.user.is_anonymous } satisfies Usuario);
        else semLogin();
      });
    });
    return () => { ativo = false; clearTimeout(nova); data.subscription.unsubscribe(); };
  },

  ouvirFotos({ codigo, limite }, cb, erro) {
    let ativo = true;
    const parar = acompanhar(codigo, "fotos", async () => {
      const { data, error } = await sb().from("fotos").select("*").order("criado_em", { ascending: false }).limit(limite);
      if (error) throw error;
      if (ativo) cb((data as Linha[]).map(paraFoto));
    }, erro);
    return () => { ativo = false; parar(); };
  },

  ouvirAberta(codigo, cb) {
    let ativo = true;
    const parar = acompanhar(codigo, "festa", async () => {
      const { data, error } = await sb().from("festa").select("aberta").single();
      if (error) throw error;
      if (ativo) cb(data.aberta);
    }, () => {});
    return () => { ativo = false; parar(); };
  },

  async definirAberta(_codigo, aberta) {
    // Sem permissão, o banco não dá erro: só não altera nenhuma linha.
    const { data, error } = await sb().from("festa").update({ aberta }).eq("id", 1).select();
    if (error) throw error;
    if (!data.length) throw { code: "permission-denied" };
  },

  async enviar({ codigo, uid, nome, midia }, progresso) {
    await entrarNaFesta(codigo);
    progresso(0.1);
    const id = crypto.randomUUID();
    const base = `${uid}/${id}`;

    const principal = await subir(`${base}.jpg`, midia.arquivo);
    if (principal.error) throw principal.error;
    progresso(0.75);
    // Sem miniatura a foto ainda aparece, então uma falha aqui não derruba o envio.
    const mini = await subir(`${base}_mini.jpg`, midia.mini);
    progresso(0.9);

    const { error } = await sb().from("fotos").insert({
      // O banco ainda tem a coluna missao, das missões que saíram do site.
      id, uid, nome, missao: "", tem_mini: !mini.error, largura: midia.largura, altura: midia.altura,
    });
    if (error) {
      await arquivos().remove([`${base}.jpg`, `${base}_mini.jpg`]);
      throw error;
    }
    progresso(1);
  },

  async apagar(_codigo, foto) {
    const { data, error } = await sb().from("fotos").delete().eq("id", foto.id).select("id");
    if (error) throw error;
    if (!data.length) throw { code: "permission-denied" };
    const base = `${foto.uid}/${foto.id}`;
    await arquivos().remove([`${base}.jpg`, `${base}_mini.jpg`]);
  },

  async entrar(email, senha) {
    const { error } = await sb().auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
  },
  async sair() {
    await sb().auth.signOut({ scope: "local" });
  },
};
