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

## Agents

Le contrat se trouve dans `server/src/agents/types.ts`. Un adaptateur reçoit le FEN, les coups légaux et l’historique, puis retourne un coup en notation UCI et un message.

Sans configuration externe, l’adaptateur local permet de tester l’application. Pour brancher un service d’agent externe, configurez `AGENT_HTTP_URL` et, si nécessaire, `AGENT_HTTP_TOKEN`.

## Supabase

Exécutez `supabase/schema.sql` dans votre projet Supabase, puis renseignez `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` côté serveur. La clé de service ne doit jamais être exposée dans l’application cliente.
