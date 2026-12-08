'use server';

/**
 * @fileOverview Expands a brief scenario description into a detailed, immersive narrative in Brazilian Portuguese.
 */

import {ai, FAST_GEMINI_CONFIG} from '@/ai/genkit';
import {z} from 'genkit';

const ExpandScenarioDescriptionInputSchema = z.object({
  scenarioName: z
    .string()
    .optional()
    .describe('Optional name of the scenario for additional context.'),
  briefDescription: z
    .string()
    .describe('A brief description of the scenario provided by the user.'),
});
export type ExpandScenarioDescriptionInput = z.infer<typeof ExpandScenarioDescriptionInputSchema>;

const ExpandScenarioDescriptionOutputSchema = z.object({
  detailedNarrative: z
    .string()
    .describe('A detailed and immersive narrative of the scenario in Brazilian Portuguese.'),
});
export type ExpandScenarioDescriptionOutput = z.infer<typeof ExpandScenarioDescriptionOutputSchema>;

export async function expandScenarioDescription(
  input: ExpandScenarioDescriptionInput
): Promise<ExpandScenarioDescriptionOutput> {
  return expandScenarioDescriptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'expandScenarioDescriptionPrompt',
  input: {schema: ExpandScenarioDescriptionInputSchema},
  output: {schema: ExpandScenarioDescriptionOutputSchema},
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre especialista em worldbuilding para RPG de mesa (como Relic Takers).
Expanda a descrição abaixo em uma narrativa rica, evocativa e imersiva em PORTUGUÊS DO BRASIL (2 a 3 parágrafos concisos), focando em atmosfera, detalhes sensoriais e ganchos de aventura para jogadores.
{{#if scenarioName}}
Nome do Cenário: {{{scenarioName}}}
{{/if}}
Descrição Breve: {{{briefDescription}}}`,
});

const expandScenarioDescriptionFlow = ai.defineFlow(
  {
    name: 'expandScenarioDescriptionFlow',
    inputSchema: ExpandScenarioDescriptionInputSchema,
    outputSchema: ExpandScenarioDescriptionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Falha ao expandir a descrição do cenário.');
    }
    return output;
  }
);
