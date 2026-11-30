# Help-Tec (Versão React + Vite)

🔗 **Link publicado na Vercel:** [https://help-tec.vercel.app](https://help-tec.vercel.app)

Recriação da página principal e do catálogo interativo do projeto **Help-Tec** utilizando React e Vite.

## Por que a versão React não funcionou no GitHub Pages do mesmo jeito que a versão em HTML puro?

A versão em HTML puro funcionou perfeitamente no GitHub Pages porque os arquivos já eram "pão pronto" (HTML, CSS e JS legíveis diretamente pelo navegador). Já o projeto em React utiliza componentes `.jsx` e pacotes que exigem um processo de compilação (o comando `npm run build`), transformando o código fonte na pasta `dist/`. O GitHub Pages atua apenas como uma vitrine estática e não executa esse processo de montagem sozinho. Além disso, as rotas absolutas geradas pelo build (`/assets/...`) quebram na estrutura de subdiretórios padrão do GitHub Pages, problema que a Vercel resolve automaticamente gerenciando o build e servindo os arquivos na raiz do domínio com deploy contínuo.
