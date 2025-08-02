// This is a server-side file!
'use server';

/**
 * @fileOverview Narrates key game events using GenAI.
 *
 * - narrateGameEvent - A function that narrates a given game event.
 * - NarrateGameEventInput - The input type for the narrateGameEvent function.
 * - NarrateGameEventOutput - The return type for the narrateGameEvent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const NarrateGameEventInputSchema = z.object({
  eventType: z
    .string()
    .describe("The type of game event to narrate (e.g., 'votingResults', 'roleReveal')."),
  eventDetails: z.record(z.any()).describe('Details about the game event.'),
  gameDescription: z
    .string()
    .describe('A description of the current state of the game, including the players, their roles, and any relevant information.'),
});
export type NarrateGameEventInput = z.infer<typeof NarrateGameEventInputSchema>;

const NarrateGameEventOutputSchema = z.object({
  narration: z.string().describe('The AI-generated narration of the game event.'),
});
export type NarrateGameEventOutput = z.infer<typeof NarrateGameEventOutputSchema>;

export async function narrateGameEvent(input: NarrateGameEventInput): Promise<NarrateGameEventOutput> {
  return narrateGameEventFlow(input);
}

const narrateGameEventPrompt = ai.definePrompt({
  name: 'narrateGameEventPrompt',
  input: {schema: NarrateGameEventInputSchema},
  output: {schema: NarrateGameEventOutputSchema},
  prompt: `You are the Game Master for a game of Mafia. Your role is to narrate key game events to keep players engaged and informed.

  Here's a description of the current game state:
  {{gameDescription}}

  Your task is to narrate the following event:
  Event Type: {{eventType}}
  Event Details: {{eventDetails}}

  Provide an engaging and informative narration of the event, suitable for delivery to the players.
  Consider the current game state and the likely impact of the event on the game.
  Ensure that the narration is clear, concise, and avoids revealing any information that should remain secret.

  Narration:`,
});

const narrateGameEventFlow = ai.defineFlow(
  {
    name: 'narrateGameEventFlow',
    inputSchema: NarrateGameEventInputSchema,
    outputSchema: NarrateGameEventOutputSchema,
  },
  async input => {
    const {output} = await narrateGameEventPrompt(input);
    return output!;
  }
);
