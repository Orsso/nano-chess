import 'dotenv/config';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './src/app';
import { AgentRegistry } from './src/agents/registry';
import { createGameStoreFromEnv } from './src/games/factory';
import { GameService } from './src/games/gameService';

const agents = new AgentRegistry();
const service = new GameService(createGameStoreFromEnv(), agents);
const app = createApp(service);
const port = Number(process.env.PORT ?? 3001);
const distPath = resolve('dist');

if (process.env.NODE_ENV === 'production' && existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (request, response, next) => {
    if (request.path.startsWith('/api/')) {
      next();
      return;
    }
    response.sendFile(resolve(distPath, 'index.html'));
  });
}

app.listen(port, '127.0.0.1', () => {
  console.log(`nano-chess listening on http://127.0.0.1:${port}`);
});
