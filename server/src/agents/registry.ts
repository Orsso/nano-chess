import type { AgentAdapter } from './types';
import { LocalAgentAdapter } from './localAdapter';
import { HttpAgentAdapter } from './httpAdapter';

export class AgentRegistry {
  private readonly adapters = new Map<string, AgentAdapter>();

  constructor() {
    this.adapters.set('local', new LocalAgentAdapter());
    const baseUrl = process.env.AGENT_HTTP_URL;
    if (baseUrl) {
      const adapter = new HttpAgentAdapter({
        baseUrl,
        token: process.env.AGENT_HTTP_TOKEN,
        name: process.env.AGENT_HTTP_NAME,
      });
      this.adapters.set(adapter.id, adapter);
    }
  }

  list(): AgentAdapter[] {
    return [...this.adapters.values()];
  }

  get(id: string): AgentAdapter {
    const adapter = this.adapters.get(id);
    if (!adapter) {
      throw new Error(`Adaptateur d’agent inconnu : ${id}`);
    }
    return adapter;
  }
}
