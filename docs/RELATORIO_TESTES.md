# Relatório de Testes e Critérios de Aceitação — KAYONGO GROUP

**Data da Verificação**: 2026-11-26  
**Classificações Utilizadas**:
1. **Aprovado** — Funcionalidade verificada e operacional em execução real.
2. **Aprovado com limitações** — Implementada e preparada tecnicamente, dependendo de credenciais ou configuração externa do utilizador.
3. **Não aprovado** — Funcionalidade não operacional ou em falha.

---

## Resultados da Verificação

| Critério | Estado | Notas Técnicas |
| :--- | :--- | :--- |
| Website abre correctamente (`/pt/`, `/en/`) | **Aprovado** | Rotas públicas bilingues servidas com resposta HTTP 200 e zero erros de compilação TypeScript (`tsc --noEmit`). |
| Menu, navegação e responsividade | **Aprovado** | Cabeçalho em 3 zonas com menu móvel dedicado e páginas públicas completas (Início, Sobre Nós, Empresas, Serviços, Notícias, Aplicações, Carreiras, Contactos, Páginas Legais e 404). |
| Alternância de idioma PT / EN | **Aprovado** | Botão PT / EN sincroniza o idioma da interface, rotas `/pt/` e `/en/`, preferência do visitante e metadados SEO. |
| Acesso administrativo e protecção contra visitantes | **Aprovado** | Rotas `/api/admin/*` rejeitam pedidos sem token (`401 Unauthorized`). Configuração inicial do primeiro Superadministrador bloqueia permanentemente após criação (`409 Conflict`). |
| Gestão do Perfil Institucional (Nome, NIF, Sede, Contactos) | **Aprovado** | Verificado via API com publicação imediata reflectida em `/api/public/portal`; campos vazios não inventam dados e exibem "Pendente de preenchimento" no painel. |
| Carregamento e substituição de logótipo e imagens | **Aprovado** | Logótipo oficial carregado pelo utilizador preservado como padrão; upload validado por assinatura binária (magic bytes) e sanitização SVG guardado em `public/uploads/`. |
| Gestão das 6 unidades de negócio, serviços, notícias e vagas | **Aprovado** | Todas as unidades iniciam em estado real (`Em desenvolvimento` / `Planeada`) e permitem edição, ocultação, reordenação e eliminação com confirmação. |
| Centro de Aplicações Android (APK) | **Aprovado** | Ordenação automática de versões garantindo que apenas a versão mais recente é destacada como actual. |
| Persistência após terminar sessão | **Aprovado** | Dados persistidos em armazenamento atómico no servidor (`data/kayongo-db.json`) e ficheiros em disco. |
| Integração externa Supabase, GitHub e Netlify | **Aprovado com limitações** | Esquema SQL (`supabase/schema.sql`), políticas RLS, `netlify.toml` e cliente `@supabase/supabase-js` estão prontos no repositório, mas a ligação efectiva à nuvem depende da criação do projecto Supabase, envio para o GitHub e configuração das variáveis de ambiente pelo utilizador. |
| Compilação e verificação estática | **Aprovado** | `npm run build` (Vite + esbuild) e `npm run lint` (`tsc --noEmit`) concluídos sem erros. |
