'use server';

import {
  generateOpeningRemarks as genRemarks,
  type GenerateOpeningRemarksInput,
  type GenerateOpeningRemarksOutput,
} from '@/ai/flows/generate-opening-remarks';
import {
  narrateGameEvent as narrateEvent,
  type NarrateGameEventInput,
  type NarrateGameEventOutput,
} from '@/ai/flows/narrate-game-events';

export async function generateOpeningRemarks(
  input: GenerateOpeningRemarksInput
): Promise<GenerateOpeningRemarksOutput> {
  return genRemarks(input);
}

export async function narrateGameEvent(
  input: NarrateGameEventInput
): Promise<NarrateGameEventOutput> {
  return narrateEvent(input);
}
