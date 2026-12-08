'use server';

/**
 * @fileOverview A flow to suggest an event name based on the scenario and event type.
 */

import {ai, FAST_GEMINI_CONFIG} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestEventNameInputSchema = z.object({
  scenarioName: z.string().optional().describe('The name of the scenario.'),
  scenarioDescription: z.string().describe('The description of the scenario.'),
  eventType: z.string().describe('The type of the event (e.g., Exploration, Wilderness, Enigma).'),
});
export type SuggestEventNameInput = z.infer<typeof SuggestEventNameInputSchema>;

const SuggestEventNameOutputSchema = z.object({
  eventName: z.string().describe('A suggested name for the event in Brazilian Portuguese.'),
});
export type SuggestEventNameOutput = z.infer<typeof SuggestEventNameOutputSchema>;

export async function suggestEventName(input: SuggestEventNameInput): Promise<SuggestEventNameOutput> {
  return suggestEventNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestEventNamePrompt',
  input: {schema: SuggestEventNameInputSchema},
  output: {schema: SuggestEventNameOutputSchema},
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um assistente especialista em worldbuilding para RPG de mesa.
Sugira um nome criativo e evocativo em PORTUGUÊS DO BRASIL para o evento abaixo.
{{#if scenarioName}}
Nome do Cenário: {{{scenarioName}}}
{{/if}}
Descrição do Cenário: {{{scenarioDescription}}}
Tipo de Evento: {{{eventType}}}`,
});

const suggestEventNameFlow = ai.defineFlow(
  {
    name: 'suggestEventNameFlow',
    inputSchema: SuggestEventNameInputSchema,
    outputSchema: SuggestEventNameOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Falha ao sugerir nome do evento.');
    }
    return output;
  }
);
