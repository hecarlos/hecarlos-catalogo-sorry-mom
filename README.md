# Sorry Mom — Catálogo de Piercings

Site próprio do estúdio **Sorry Mom** (Tattoo • Piercing, since 2018),
independente do Muse: página pública que as clientes abrem pelo WhatsApp
ou Instagram, e área da administradora para a Gisele editar tudo sozinha.

- **Público:** as 10 joias com foto do produto, nome, especificações e
  preço (“Preço sob consulta” enquanto não definido). Clicar numa joia abre
  o detalhe. Botão de WhatsApp: **(51) 99363-7995**.
- **Admin:** login só da Gisele (`pereiragisele988@gmail.com`). Ela edita
  preço, taxa de colocação, promoção, observações, especificações, adiciona
  ou remove joias, troca a foto do produto e adiciona até 4 fotos de
  trabalho por joia. Tudo salvo no Firestore e visível para as clientes
  na hora.
- **Importar do fornecedor:** na área da admin, cole o link de um produto
  da Infinity Piercing e o site puxa foto, especificações e variações
  (o preço do fornecedor é só referência).

## Visual

Paleta oficial tirada da logo do estúdio: fundo preto, texto branco em
serifada (“SORRY MOM”), detalhes neon rosa e azul das mãos, e a imagem da
logo no cabeçalho.

## Tecnologias (tudo gratuito)

React + Vite + Firebase (Authentication, Firestore e Storage, plano
Spark gratuito). Hospedagem: GitHub Pages (grátis) ou Firebase Hosting
(grátis). Nenhum serviço pago.

## Ativar o login e a edição (passo único, feito uma vez)

O site já funciona sem isto, mostrando as 10 joias iniciais. Para a
Gisele conseguir entrar e editar, é preciso criar o projeto no Firebase
— isto é feito no navegador, no console do Google, e não dá para fazer
por aqui:

1. Em [console.firebase.google.com](https://console.firebase.google.com),
   crie um projeto (nome sugerido: `sorry-mom-catalogo`), plano Spark
   (gratuito). Não ative nada pago.
2. **Authentication > Sign-in method:** ative “E-mail/senha”.
3. **Authentication > Users > Add user:** crie o usuário
   `pereiragisele988@gmail.com` com uma senha provisória escolhida por
   você. Anote-a num lugar seguro e passe só para a Gisele.
4. **Firestore Database > Create database:** modo de produção, região
   `southamerica-east1` (São Paulo). Depois publique as regras deste
   repositório (`firestore.rules`) — pelo console ou com
   `firebase deploy --only firestore:rules`.
5. **Storage:** ative e publique as regras (`storage.rules`).
6. **Configurações do projeto > Seus apps > Web:** crie um app Web e
   copie os valores para um arquivo `.env` (veja `.env.example`).
7. Na área da admin, clique em **“Carregar as 10 joias iniciais”** para
   gravar as 10 joias no Firestore.
8. **A Gisele troca a senha no primeiro acesso:** na área da admin, em
   “Trocar minha senha”, ela informa a senha provisória e define a senha
   dela. A senha provisória não fica escrita em nenhum lugar do site.

Para o site publicado usar o Firebase, cadastre os mesmos valores do
`.env` como segredos do repositório em **Settings > Secrets and
variables > Actions** (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
`VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`) e faça um
novo push — o deploy do GitHub Pages roda sozinho.

## Publicar no GitHub Pages

1. Crie o repositório `hecarlos/catalogo-sorry-mom` (público, para o
   Pages gratuito) e suba estes arquivos na branch `main`.
2. Em **Settings > Pages > Build and deployment**, escolha
   **GitHub Actions** como fonte.
3. O workflow `.github/workflows/deploy-pages.yml` faz o build e publica
   a cada push na `main`. O endereço fica
   `https://hecarlos.github.io/catalogo-sorry-mom/`.

## Rodar no computador

```bash
npm install
cp .env.example .env   # preencher com as chaves do Firebase (opcional)
npm run dev
```

## Arquivos principais

- `src/data/seed.js` — as 10 joias iniciais (nome, especificações, preço vazio).
- `src/data/images.js` — logo e fotos dos produtos embutidas (a marca
  d’água SORRY MOM das fotos é a marca do estúdio e foi mantida).
- `src/components/Catalog.jsx` — página pública e detalhe da joia.
- `src/components/Admin.jsx` — login, edição, importação do fornecedor e
  troca de senha.
- `src/firebase/` — configuração, acesso ao Firestore/Storage e importação.
- `firestore.rules` / `storage.rules` — só a Gisele escreve; todo mundo lê.
