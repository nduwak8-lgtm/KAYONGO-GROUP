# KAYONGO GROUP — Portal Institucional e Painel Administrativo

Portal empresarial bilingue (Português `/pt/` e Inglês `/en/`) e sistema completo de gestão de conteúdos (`/admin`) para a **KAYONGO GROUP**.

## Arquitectura do Projecto

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router DOM.
- **Backend / Persistência Local**: Servidor Express (`server.ts`) com persistência atómica em disco (`data/kayongo-db.json`), armazenamento seguro de imagens (`public/uploads/`), autenticação com `crypto.scryptSync` + tokens Bearer assinados com HMAC-SHA256 e controlo de acesso por perfis (`super_admin`, `admin`, `editor`).
- **Esquema Supabase (`supabase/schema.sql`)**: Estrutura completa das 12 tabelas PostgreSQL com políticas de segurança RLS (Row Level Security) e bucket de armazenamento `kayongo-media` pronta para ligação em produção.

## Tabelas e Módulos Implementados

1. `company_profile` — Identificação empresarial (NIF, denominação social, registo), sede, contactos, logótipos e textos institucionais PT/EN com rascunho e publicação.
2. `business_units` — Gestão das unidades empresariais (Logística, Segurança, Hospitalidade, Formação, Digital, Comercial e futuras unidades) com estado operacional real.
3. `services` — Catálogo de serviços por categoria, associação a unidades e disponibilidade.
4. `pages` — Páginas legais (Privacidade, Cookies, Termos, FAQ) e páginas personalizadas.
5. `news` — Notícias institucionais bilingues com destaque e agendamento.
6. `applications` — Centro de aplicações Android (APK) com controlo automático da versão mais recente.
7. `media_library` — Biblioteca multimédia para carregamento e reutilização de imagens.
8. `contact_messages` — Caixa de entrada das mensagens enviadas pelo formulário público.
9. `job_opportunities` — Gestão de vagas de emprego.
10. `admin_users` — Utilizadores administrativos e níveis de permissão.
11. `audit_logs` — Registo de alterações com restauro de versões anteriores.
12. `site_settings` — Idioma predefinido, SEO e cópia de segurança JSON.

## Instalação e Execução Local

```bash
npm install
cp .env.example .env
npm run dev
```

A aplicação fica disponível em `http://localhost:3000`:
- Website público: `/pt/` e `/en/`
- Painel administrativo: `/admin`

## Configuração Inicial do Superadministrador

Por segurança, não existem palavras-passe predefinidas no código-fonte.
No primeiro acesso a `/admin`, o sistema apresenta o ecrã de **Configuração Inicial do Superadministrador** para definir o nome, e-mail institucional e palavra-passe (mínimo de 10 caracteres). Após a criação do primeiro utilizador, o registo inicial é permanentemente bloqueado.

Opcionalmente, defina `ADMIN_BOOTSTRAP_TOKEN` no ambiente para exigir um código de servidor adicional durante a configuração inicial.

## Publicação no GitHub e Netlify

1. Crie um repositório no GitHub e envie o código-fonte (`git push origin main`).
2. Configure um projecto no **Supabase** e execute o ficheiro `supabase/schema.sql` no SQL Editor para criar as 12 tabelas e políticas RLS.
3. No **Netlify**, ligue o repositório GitHub com as definições do `netlify.toml`:
   - Comando de compilação: `npm run build`
   - Directório de publicação: `dist`
4. Adicione as variáveis de ambiente no painel do Netlify (ver `.env.example`).
5. Para publicação full-stack com o servidor Express integrado (`server.ts`), utilize `npm run build` seguido de `npm start`.
