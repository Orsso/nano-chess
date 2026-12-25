import express, { type NextFunction, type Request, type Response } from 'express';
import type { GameService } from './games/gameService';
import { HttpError } from './httpError';

type AsyncRoute = (request: Request, response: Response) => Promise<void>;

const asyncRoute = (handler: AsyncRoute) => (request: Request, response: Response, next: NextFunction) => {
  void handler(request, response).catch(next);
};

export function createApp(service: GameService): express.Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.get('/api/agents', asyncRoute(async (_request, response) => {
    response.json(await service.listAgents());
  }));

  app.post('/api/games', asyncRoute(async (request, response) => {
    const body = request.body as { agentId?: unknown; playerColor?: unknown };
    const playerColor = body.playerColor === 'white' || body.playerColor === 'black'
      ? body.playerColor
      : 'random';
    const game = await service.createGame({
      agentId: typeof body.agentId === 'string' ? body.agentId : undefined,
      playerColor,
    });
    response.status(201).json(game);
  }));

  app.get('/api/games/:id', asyncRoute(async (request, response) => {
    response.json(await service.getGame(request.params.id));
  }));

  app.post('/api/games/:id/moves', asyncRoute(async (request, response) => {
    const body = request.body as { move?: unknown };
    if (typeof body.move !== 'string') {
      throw new HttpError(400, 'Le champ “move” est requis.');
    }
    response.json(await service.playUserMove(request.params.id, body.move));
  }));

  app.post('/api/games/:id/messages', asyncRoute(async (request, response) => {
    const body = request.body as { content?: unknown };
    if (typeof body.content !== 'string') {
      throw new HttpError(400, 'Le champ “content” est requis.');
    }
    response.json(await service.chat(request.params.id, body.content));
  }));

  app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    void next;
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Erreur interne du serveur.';
    response.status(status).json({ error: message });
  });

  return app;
}
