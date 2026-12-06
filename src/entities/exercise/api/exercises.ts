import { cache, cached } from '@/shared/offline';
import type { Exercise } from '../model/exercise';
import { texts } from '../texts';

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/exercises' + path, { signal });
  if (!response.ok) throw new Error(response.status === 404 ? texts.uprazhnenieNeNaydeno : texts.neUdalosZagruzitUprazhneniya);
  return response.json();
}

export async function loadExercises(signal?: AbortSignal) {
  try {
    const cards = await request<Exercise[]>('', signal);
    await cache('exercise-cards', cards).catch(() => {});
    return cards;
  } catch (error) {
    if (error instanceof TypeError) {
      const cards = await cached<Exercise[]>('exercise-cards');
      if (cards) return cards;
    }
    throw error;
  }
}

export async function loadExercise(id: string, signal?: AbortSignal) {
  try {
    return await request<Exercise>('/' + encodeURIComponent(id), signal);
  } catch (error) {
    if (error instanceof TypeError) {
      const card = (await cached<Exercise[]>('exercise-cards'))?.find((item) => item.id === id);
      if (card) return card;
    }
    throw error;
  }
}
