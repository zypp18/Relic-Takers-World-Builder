'use server';

/**
 * @fileOverview A flow to suggest an event name based on the scenario and event type.
 *
 * - suggestEventName - A function that handles the event name suggestion process.
 * - SuggestEventNameInput - The input type for the suggestEventName function.
 * - SuggestEventNameOutput - The return type for the suggestEventName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestEventNameInputSchema = z.object({
  scenarioDescription: z.string().describe('The description of the scenario.'),
  eventType: z.string().describe('The type of the event (e.g., Exploration, Wilderness, Enigma).'),
});
export type SuggestEventNameInput = z.infer<typeof SuggestEventNameInputSchema>;

const SuggestEventNameOutputSchema = z.object({
  eventName: z.string().describe('A suggested name for the event.'),
});
export type SuggestEventNameOutput = z.infer<typeof SuggestEventNameOutputSchema>;

export async function suggestEventName(input: SuggestEventNameInput): Promise<SuggestEventNameOutput> {
  return suggestEventNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestEventNamePrompt',
  input: {schema: SuggestEventNameInputSchema},
  output: {schema: SuggestEventNameOutputSchema},
  prompt: `You are an expert worldbuilding assistant, skilled at creating evocative names for locations and events within a role-playing game setting.

  Given the following scenario description and event type, suggest a creative and fitting name for the event.

  Scenario Description: {{{scenarioDescription}}}
  Event Type: {{{eventType}}}

  Name:`,
});

const suggestEventNameFlow = ai.defineFlow(
  {
    name: 'suggestEventNameFlow',
    inputSchema: SuggestEventNameInputSchema,
    outputSchema: SuggestEventNameOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
