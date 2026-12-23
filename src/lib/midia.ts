import type { Midia } from "./tipos";

const LADO_FOTO = 2048;
const LADO_MINI = 640;
/** Um pouco abaixo dos 3 MB que o bucket "fotos" aceita. */
const LIMITE = 2.8 * 1024 * 1024;

/** Erro com mensagem pronta para mostrar à pessoa. */
export class ErroMidia extends Error {}

function reduzir(fonte: CanvasImageSource, w: number, h: number, lado: number, qualidade: number) {
  const escala = Math.min(1, lado / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * escala));
  canvas.height = Math.max(1, Math.round(h * escala));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ErroMidia("O celular ficou sem memória. Envie menos fotos por vez.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(fonte, 0, 0, canvas.width, canvas.height);
  const { width, height } = canvas;
  return new Promise<{ blob: Blob; width: number; height: number }>((ok, falha) =>
    canvas.toBlob((blob) => {
      canvas.width = canvas.height = 0; // libera memória no iPhone
      if (blob) ok({ blob, width, height });
      else falha(new ErroMidia("O celular ficou sem memória. Envie menos fotos por vez."));
    }, "image/jpeg", qualidade),
  );
}

export async function preparar(arquivo: File): Promise<Midia> {
  if (arquivo.type.startsWith("video/")) throw new ErroMidia("Aqui entram só fotos. Mande o vídeo no grupo da família.");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new ErroMidia("Este formato de foto não abre aqui. Tire um print dela e envie o print.");
    });
    // Redesenhar também remove a localização gravada na foto.
    let grande = await reduzir(img, img.naturalWidth, img.naturalHeight, LADO_FOTO, 0.82);
    // O Supabase recusa arquivos acima de 3 MB: fotos com muito detalhe são comprimidas de novo.
    for (const [lado, qualidade] of [[LADO_FOTO, 0.7], [1600, 0.7], [1280, 0.65]] as const) {
      if (grande.blob.size <= LIMITE) break;
      grande = await reduzir(img, img.naturalWidth, img.naturalHeight, lado, qualidade);
    }
    if (grande.blob.size > LIMITE) throw new ErroMidia("Esta foto é grande demais. Tire um print dela e envie o print.");
    const mini = await reduzir(img, img.naturalWidth, img.naturalHeight, LADO_MINI, 0.72);
    return {
      arquivo: grande.blob, mini: mini.blob, largura: grande.width, altura: grande.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
