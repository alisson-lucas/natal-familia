import config from "../../festa.config.json";

export const nomeFesta = config.nome;
export const envioEncerradoPorData = () =>
  Date.now() > Date.parse(`${config.enviosAte}T23:59:59-03:00`);
