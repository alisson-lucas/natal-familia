export type Foto = {
  id: string;
  uid: string;
  nome: string;
  missao: string;
  url: string;
  mini: string | null;
  /** Endereço que salva o arquivo em vez de abrir. */
  baixar: string;
  largura: number;
  altura: number;
  criadoEm: Date;
};

export type Midia = {
  arquivo: Blob;
  mini: Blob;
  largura: number;
  altura: number;
};

export type Usuario = { uid: string; admin: boolean };

export type Envio = { codigo: string; uid: string; nome: string; missao: string; midia: Midia };

export interface Dados {
  demo: boolean;
  ouvirUsuario(cb: (u: Usuario) => void, erro: (e: unknown) => void): () => void;
  ouvirFotos(
    q: { codigo: string; missao?: string; limite: number },
    cb: (fotos: Foto[]) => void,
    erro: (e: unknown) => void,
  ): () => void;
  ouvirAberta(codigo: string, cb: (aberta: boolean) => void): () => void;
  definirAberta(codigo: string, aberta: boolean): Promise<void>;
  enviar(envio: Envio, progresso: (fracao: number) => void): Promise<void>;
  apagar(codigo: string, foto: Foto): Promise<void>;
  entrar(email: string, senha: string): Promise<void>;
  sair(): Promise<void>;
}
