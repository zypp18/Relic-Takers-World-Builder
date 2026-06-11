'use server';

/**
 * @fileOverview This file defines a Genkit flow for expanding a brief scenario description into a detailed, immersive narrative.
 *
 * - expandScenarioDescription - A function that takes a brief scenario description and returns a detailed narrative.
 * - ExpandScenarioDescriptionInput - The input type for the expandScenarioDescription function.
 * - ExpandScenarioDescriptionOutput - The return type for the expandScenarioDescription function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExpandScenarioDescriptionInputSchema = z.object({
  briefDescription: z
    .string()
    .describe('A brief description of the scenario provided by the user.'),
});
export type ExpandScenarioDescriptionInput = z.infer<typeof ExpandScenarioDescriptionInputSchema>;

const ExpandScenarioDescriptionOutputSchema = z.object({
  detailedNarrative: z
    .string()
    .describe('A detailed and immersive narrative of the scenario.'),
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
  prompt: `You are an expert worldbuilder, skilled at taking brief descriptions of scenarios and expanding them into detailed, immersive narratives.

  Expand the following scenario description into a rich and evocative narrative, suitable for use in a role-playing game setting. Focus on sensory details, atmosphere, and potential points of interest for players.

  Brief Description: {{{briefDescription}}}`,
});

const expandScenarioDescriptionFlow = ai.defineFlow(
  {
    name: 'expandScenarioDescriptionFlow',
    inputSchema: ExpandScenarioDescriptionInputSchema,
    outputSchema: ExpandScenarioDescriptionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
