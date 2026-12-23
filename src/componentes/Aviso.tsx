import { dados } from "@/lib/dados";

/** Tela inteira com uma explicação e o que fazer. */
export function Aviso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="papel grid min-h-dvh place-items-center p-5">
      <div className="max-w-md rounded-md bg-neve text-pinheiro p-7">
        <h1 className="font-letreiro text-3xl leading-tight text-vermelho">{titulo}</h1>
        <div className="mt-3">{children}</div>
      </div>
    </main>
  );
}

export const SemCodigo = () => (
  <Aviso titulo="Entre pelo QR code">
    Aponte a câmera do celular para um dos cartões espalhados pela casa. Ele abre a página da festa.
  </Aviso>
);

export const CodigoErrado = () => (
  <Aviso titulo="Este QR code não abriu a festa">
    Aponte a câmera para outro cartão. Se continuar assim, confira se o celular está com internet.
  </Aviso>
);

export const FaixaDemo = () =>
  dados.demo ? (
    <p className="bg-pinheiro px-4 py-2 text-center text-sm text-white print:hidden">
      Demonstração: o Supabase ainda não foi configurado e as fotos somem ao recarregar.
    </p>
  ) : null;
