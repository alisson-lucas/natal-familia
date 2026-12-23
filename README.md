# Natal da família

Convidados apontam a câmera para um QR code, enviam fotos e veem tudo num mural.
Next.js, Tailwind CSS e Supabase (banco, arquivos e login), hospedado na Vercel.

## Ver agora, sem Supabase

    npm install
    npm run dev

Abra http://localhost:3000. Sem o `.env.local` preenchido, o site roda em demonstração.

## Colocar no ar

### 1. No Supabase (supabase.com)

1. Crie um projeto na região **São Paulo**.
2. **Authentication > Sign In / Providers**: ative **Allow anonymous sign-ins** e deixe **Email** ativo.
3. **Authentication > Rate Limits**: aumente o limite de **anonymous users** de 30 para **300** por hora.
   Na festa todos usam o mesmo Wi-Fi, e com 30 os últimos celulares seriam barrados.
4. **Authentication > Users > Add user > Create new user**: seu e-mail e uma senha, com **Auto Confirm User** marcado.
5. Clique em **Connect**, no topo, e copie a **Project URL** e a **Publishable key**.

### 2. No computador

    npm run preparar                       cria o .env.local e o código secreto

Preencha o `.env.local` e rode `npm run preparar` de novo. Ele gera `supabase/rodar-no-supabase.sql`.
Cole o conteúdo desse arquivo no **SQL Editor** do Supabase e clique em **Run**. Depois:

    npm run conferir                       testa envio, mural ao vivo, bloqueios e exclusão

### 3. Na Vercel

1. Crie o projeto: importe o repositório do GitHub ou rode `npx vercel@latest` nesta pasta.
2. Em **Settings > Environment Variables**, cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os valores do `.env.local`.
   Não cadastre `CODIGO_FESTA` nem `EMAIL_ADMIN`: o site não usa.
3. Publique: `npm run publicar-site`, ou um novo push se usou o GitHub. Sem as variáveis, a publicação para com um aviso.
4. Coloque o endereço de produção em `ENDERECO_SITE`, no `.env.local`, e rode `npm run preparar` para ver os links da festa.

Use sempre o endereço de produção. Os endereços de prévia da Vercel podem pedir login aos convidados.

Abra o link de QR codes **no site publicado** e imprima.
Não mude o `CODIGO_FESTA` nem o endereço do site depois de imprimir: os QR codes param de funcionar.

## Páginas

| Endereço | Para quê |
| --- | --- |
| `/` | Enviar fotos |
| `/mural` | Ver, baixar e apagar as próprias fotos |
| `/tv` | Slideshow para a TV da sala |
| `/qrcodes` | Cartões para imprimir, com um do Wi-Fi |
| `/painel` | Encerrar envios e liberar a exclusão de qualquer foto |

## Mudar nome, missões e data final

Edite `festa.config.json` e publique o site de novo. Se mudar a data, rode também `npm run preparar` e o SQL no Supabase. Não mude o `id` de uma missão depois de imprimir os cartões.

## Depois da festa

    npm run baixar                         salva tudo em fotos-baixadas

Faça isso logo: projetos grátis do Supabase são pausados após uma semana sem uso.

## Segurança

- O plano grátis guarda 1 GB, cerca de 1.500 fotos.
- Só entra quem tem o código que está nos QR codes. Quem recebe o link também entra.
- O `.env.local`, o SQL gerado e as fotos baixadas ficam fora do Git.
- A localização gravada nas fotos é removida antes do envio.
