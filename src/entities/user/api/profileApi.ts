import { refreshSession } from '@/shared/api/session';
import { localCalendarDate } from '@/shared/lib';
import { texts } from '../texts';

export const profileGoals = [
  'weight_loss',
  'strength',
  'maintenance',
  'wellness',
] as const;

export const profileRestrictions = [
  'jumps',
  'hangs',
  'spinal_loading',
  'deep_squats',
  'floor_exercises',
] as const;

type ProfileGoal = (typeof profileGoals)[number];
type ProfileRestriction = (typeof profileRestrictions)[number];

export type SelfTest = {
  push: number;
  squat: number;
  pull: number;
  plank: number;
};

export type Questionnaire = {
  goal: ProfileGoal;
  sessions_per_week: number;
  session_minutes: number;
  birth_year: number;
  display_name: string | null;
  restriction_codes: ProfileRestriction[];
  par_q_acknowledged: boolean;
  fitness_level: number;
};

type QuestionnaireInput = Omit<Questionnaire, 'fitness_level' | 'display_name'> & {
  display_name: string;
  self_test: SelfTest | null;
};

export class ProfileSessionExpired extends Error {}

async function requestProfile<T>(options?: RequestInit): Promise<T> {
  const request = () => fetch('/api/me/profile', {
    ...options,
    credentials: 'same-origin',
  });

  let response = await request();

  if (response.status === 401) {
    const refresh = await refreshSession();

    if (refresh.status === 401) {
      throw new ProfileSessionExpired();
    }

    if (!refresh.ok) {
      throw new Error(texts.neUdalosObnovitSessiyu);
    }

    response = await request();
  }

  if (response.status === 401) {
    throw new ProfileSessionExpired();
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : texts.neUdalosObrabotatAnketuProverteVvedyonnye,
    );
  }

  return response.json();
}

export function loadQuestionnaire() {
  return requestProfile<Questionnaire | null>();
}

export function saveQuestionnaire(payload: QuestionnaireInput) {
  return requestProfile<Questionnaire>({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Local-Date': localCalendarDate() },
    body: JSON.stringify(payload),
  });
}