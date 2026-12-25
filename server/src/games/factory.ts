import type { GameStore } from './store';
import { InMemoryGameStore } from './store';
import { SupabaseGameStore } from './supabaseStore';

export function createGameStoreFromEnv(): GameStore {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (url && serviceRoleKey) {
    return new SupabaseGameStore(url, serviceRoleKey);
  }
  if (url && publishableKey) {
    return new SupabaseGameStore(url, publishableKey);
  }
  return new InMemoryGameStore();
}
