# nano-chess

Application d’échecs mobile-first, avec des adversaires agents interchangeables.

## Stack

- React, TypeScript et Vite pour l’interface mobile-first
- Node.js et Express pour l’API
- chess.js pour les règles des échecs
- Supabase pour la persistance
- Adaptateurs d’agents interchangeables

## Développement

```bash
npm install
cp .env.example .env
npm run dev
```

L’interface est disponible sur `http://localhost:5173` et l’API sur `http://localhost:3001`.

Sans configuration Supabase, l’API utilise un store en mémoire.

## Supabase

Exécutez `supabase/schema.sql` dans votre projet Supabase, puis renseignez `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` côté serveur. La clé de service ne doit jamais être exposée dans l’application cliente.

Pour un test local avec la clé publishable, utilisez `SUPABASE_PUBLISHABLE_KEY` à la place. Dans ce cas, la RLS s’applique et les policies doivent autoriser les opérations nécessaires.

La RLS est activée sur les tables. Adaptez les policies à votre usage avant toute mise en production.

## Agents

Le contrat se trouve dans `server/src/agents/types.ts`. Un adaptateur reçoit le FEN, les coups légaux et l’historique, puis retourne un coup en notation UCI et un message.

Sans configuration externe, l’adaptateur local permet de tester l’application. Pour brancher un service d’agent externe compatible avec l’API HTTP définie dans `server/src/agents/httpAdapter.ts`, configurez `AGENT_HTTP_URL` et, si nécessaire, `AGENT_HTTP_TOKEN` et `AGENT_HTTP_NAME`.

L’adaptateur ACP natif n’est pas inclus dans cette version.

## API

- `GET /api/health`
- `GET /api/agents`
- `POST /api/games`
- `GET /api/games/:id`
- `POST /api/games/:id/moves`
- `POST /api/games/:id/messages`

## Vérifications

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
