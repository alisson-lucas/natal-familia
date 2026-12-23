// Usado só enquanto o .env.local está vazio, para ver o site sem o Supabase.
// As fotos ficam na memória e somem ao recarregar. Na Vercel, a publicação para se faltar configuração.
import { missoes } from "./festa";
import type { Dados, Foto } from "./tipos";

let fotos: Foto[] = [];
let aberta = true;
let usuario = { uid: "eu", admin: false };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
const assinar = (f: () => void) => {
  ouvintes.add(f);
  const t = setTimeout(f);
  return () => { clearTimeout(t); ouvintes.delete(f); };
};

function semear() {
  if (fotos.length) return;
  const nomes = ["Tia Célia", "Vovó Lourdes", "Pedro", "Marina", "Tio Beto"];
  const cores = [["#f6a21e", "#d9374b"], ["#7cc6bd", "#0e5a3c"], ["#f3b8c2", "#b3243a"], ["#ffd977", "#0e5a3c"]];
  fotos = Array.from({ length: 14 }, (_, i) => {
    const [w, h] = [[900, 1200], [1200, 900], [1000, 1000]][i % 3];
    const [a, b] = cores[i % cores.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${a}"/><g fill="${b}"><circle cx="${w * 0.36}" cy="${h * 0.5}" r="110"/><rect x="${w * 0.36 - 190}" y="${h * 0.5 + 130}" width="380" height="900" rx="190"/><circle cx="${w * 0.68}" cy="${h * 0.58}" r="95"/><rect x="${w * 0.68 - 160}" y="${h * 0.58 + 112}" width="320" height="900" rx="160"/></g></svg>`;
    const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return {
      id: `d${i}`, uid: i === 2 ? "eu" : "outro", nome: nomes[i % 5], missao: missoes[i % missoes.length]?.id ?? "",
      url, mini: url, baixar: url, largura: w, altura: h, criadoEm: new Date(Date.now() - i * 6e5),
    };
  });
}

export const dadosDemo: Dados = {
  demo: true,
  ouvirUsuario: (cb) => assinar(() => cb(usuario)),
  ouvirFotos({ missao, limite }, cb) {
    semear();
    return assinar(() => cb(fotos.filter((f) => !missao || f.missao === missao).slice(0, limite)));
  },
  ouvirAberta: (_c, cb) => assinar(() => cb(aberta)),
  async definirAberta(_c, a) { aberta = a; avisar(); },
  async enviar({ uid, nome, missao, midia }, progresso) {
    semear();
    for (let i = 1; i <= 5; i++) {
      await new Promise((r) => setTimeout(r, 120));
      progresso(i / 5);
    }
    const url = URL.createObjectURL(midia.arquivo);
    fotos = [{
      id: crypto.randomUUID(), uid, nome, missao, url, baixar: url, mini: URL.createObjectURL(midia.mini),
      largura: midia.largura, altura: midia.altura, criadoEm: new Date(),
    }, ...fotos];
    avisar();
  },
  async apagar(_c, foto) { fotos = fotos.filter((f) => f.id !== foto.id); avisar(); },
  async entrar() { usuario = { uid: "admin", admin: true }; avisar(); },
  async sair() { usuario = { uid: "eu", admin: false }; avisar(); },
};
