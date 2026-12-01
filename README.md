# Help-Tec (Versão React + Vite)

🔗 **Link publicado na Vercel:** [https://help-tec.vercel.app](https://help-tec.vercel.app)

Recriação da página principal e do catálogo interativo do projeto **Help-Tec** utilizando React e Vite.

## Por que a versão React não funcionou no GitHub Pages do mesmo jeito que a versão em HTML puro?

A versão em HTML puro funcionou perfeitamente no GitHub Pages porque os arquivos já eram "pão pronto" (HTML, CSS e JS legíveis diretamente pelo navegador). Já o projeto em React utiliza componentes `.jsx` e pacotes que exigem um processo de compilação (o comando `npm run build`), transformando o código fonte na pasta `dist/`. O GitHub Pages atua apenas como uma vitrine estática e não executa esse processo de montagem sozinho. Além disso, as rotas absolutas geradas pelo build (`/assets/...`) quebram na estrutura de subdiretórios padrão do GitHub Pages, problema que a Vercel resolve automaticamente gerenciando o build e servindo os arquivos na raiz do domínio com deploy contínuo.

## Funcionalidades

- Catálogo completo com 12 produtos, imagens, busca e filtro por categoria.
- Projeto individual desenvolvido por Davi Locatel.
- Assistente Celeste para catálogo, pedidos e chamados de suporte.
- Carrinho e favoritos persistidos no Supabase para contas autenticadas.
- Pedidos, produtos e chamados de suporte persistidos no banco.
- Layout responsivo para celular e computador.

## Integrações

O catálogo, carrinho, favoritos, pedidos e chamados são persistidos no Supabase. O catálogo mantém dados locais como fallback quando o serviço não está configurado. Cobrança financeira e emissão fiscal ficam fora do frontend por exigirem credenciais e serviços externos autorizados.

## Autenticação Supabase

1. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os valores públicos do projeto Supabase. Nunca coloque uma chave `service_role` no frontend.
2. Execute `supabase/setup-auth.sql` no SQL Editor do Supabase.
3. Crie uma conta no site. Novas contas recebem `customer`. Para permitir atendimento, atribua `employee` pelo SQL Editor usando o exemplo comentado no arquivo SQL. O usuário não pode conceder o próprio papel.
4. Configure as mesmas variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em Vercel → Settings → Environment Variables e faça um novo deploy.

O acesso de funcionário/dono só é liberado após o Supabase confirmar o papel do usuário. Sem as variáveis de ambiente e a tabela/política configuradas, o formulário informa que a autenticação está indisponível.

## Dados e Persistência (Supabase)

- **O que fica guardado:** a lista de itens de cada pedido (produto, nome e preço), o valor total e a data de criação. Esses registros são vinculados ao identificador `user_id` da conta autenticada.
- **Onde fica guardado:** no Supabase, na tabela `public.helptec_pedidos`. A leitura e a criação usam RLS (`Row Level Security`) e permitem acesso apenas ao próprio usuário autenticado. E-mail, senha e dados de pagamento não são enviados nem armazenados por esta funcionalidade.
- **Por que escolhemos este caminho:** usamos o servidor externo do Supabase em vez do `localStorage` para a lista definitiva de pedidos, pois os dados continuam após F5, fechamento do navegador e troca de dispositivo. A tela monta a lista consultando a tabela ao abrir e após o registro de um pedido.
- **O que mudaria num banco de verdade na UC8:** seriam adicionados campos normalizados de clientes e produtos, estoque com transações, status de pedido, atualização segura por funcionários, auditoria, backups, índices mais completos e pagamentos/autenticação processados pelo backend. O frontend não receberia uma chave administrativa.

## Executar localmente

```bash
npm install
npm run dev
```

Para validar a versão de produção:

```bash
npm run build
npm run preview
```

## Implantação no Supabase

Projeto remoto configurado:

- Organização: `Help-Tec`
- Projeto: `Help-Tec`
- Project Ref: `wkqqwcozhifxsotquuec`
- Região: `us-west-2`

Depois de obter as credenciais públicas do projeto, copie `.env.example` para `.env.local` e substitua os valores:

```bash
npm run supabase:login
npm run supabase:link -- --project-ref SEU_PROJECT_REF
npm run supabase:db:setup -- --project-ref SEU_PROJECT_REF
npm run supabase:function:deploy -- --project-ref SEU_PROJECT_REF
npm run supabase:secret:openai -- SUA_CHAVE_OPENAI
```

Antes do deploy, execute o SQL em `supabase/setup-auth.sql` quando a conta não puder usar o script automático.

Para criar todas as tabelas do sistema em uma instalação nova, execute
`supabase/schema-helptec.sql` no SQL Editor do Supabase. Esse arquivo contém
produtos, usuários/papéis, carrinho, favoritos, pedidos, chamados e mensagens,
junto das políticas básicas de RLS.

Não registre `service_role`, `SUPABASE_ACCESS_TOKEN`, `OPENAI_API_KEY` ou credenciais de pagamento no frontend, no `.env.local` ou no repositório.
