import config from "../../festa.config.json";

export type Missao = { id: string; local: string; titulo: string; convite: string };

export const nomeFesta = config.nome;
export const missoes: Missao[] = config.missoes;
export const acharMissao = (id: string | null | undefined) => missoes.find((m) => m.id === id);
export const envioEncerradoPorData = () =>
  Date.now() > Date.parse(`${config.enviosAte}T23:59:59-03:00`);
