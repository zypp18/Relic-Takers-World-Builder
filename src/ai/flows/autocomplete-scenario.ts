'use server';

/**
 * @fileOverview Auto-completes blank fields when creating a new RPG scenario.
 * Only generates the fields left blank by the user, basing them on any filled fields
 * (or creating everything from scratch if all fields are blank).
 */

import {ai, FAST_GEMINI_CONFIG} from '@/ai/genkit';
import {z} from 'genkit';

const AutocompleteScenarioInputSchema = z.object({
  name: z.string().optional().describe('Scenario name if provided by the user.'),
  description: z.string().optional().describe('Scenario description if provided by the user.'),
});
export type AutocompleteScenarioInput = z.infer<typeof AutocompleteScenarioInputSchema>;

const AutocompleteScenarioOutputSchema = z.object({
  name: z.string().describe('Nome do cenário em Português do Brasil.'),
  description: z.string().describe('Descrição rica e imersiva do cenário em Português do Brasil.'),
});
export type AutocompleteScenarioOutput = z.infer<typeof AutocompleteScenarioOutputSchema>;

export async function autocompleteScenario(
  input: AutocompleteScenarioInput
): Promise<AutocompleteScenarioOutput> {
  return autocompleteScenarioFlow(input);
}

const generateBothPrompt = ai.definePrompt({
  name: 'autocompleteScenarioBothPrompt',
  input: {schema: z.object({})},
  output: {schema: AutocompleteScenarioOutputSchema},
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre especialista em worldbuilding para RPG de mesa (como Relic Takers).
Crie do zero um cenário original, marcante e inspirador em PORTUGUÊS DO BRASIL.
- "name": Um nome evocativo e memorável para o cenário (ex: "Arquipélago das Brumas Rubras", "Vale dos Colossos Adormecidos").
- "description": Uma descrição imersiva (2 parágrafos concisos) detalhando a geografia, atmosfera, mistérios, perigos e possíveis ganchos para aventuras e busca por relíquias.`,
});

const generateDescriptionOnlyPrompt = ai.definePrompt({
  name: 'autocompleteScenarioDescriptionPrompt',
  input: {schema: z.object({name: z.string()})},
  output: {
    schema: z.object({
      description: z.string().describe('Descrição rica e imersiva do cenário em Português do Brasil.'),
    }),
  },
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre especialista em worldbuilding para RPG de mesa (como Relic Takers).
Com base exclusivamente no nome do cenário fornecido pelo usuário, crie uma descrição rica, atmosférica e imersiva em PORTUGUÊS DO BRASIL (2 parágrafos concisos) explorando geografia, clima, mistérios, perigos e pontos de interesse.

Nome do Cenário: {{{name}}}`,
});

const generateNameOnlyPrompt = ai.definePrompt({
  name: 'autocompleteScenarioNamePrompt',
  input: {schema: z.object({description: z.string()})},
  output: {
    schema: z.object({
      name: z.string().describe('Nome evocativo e memorável do cenário em Português do Brasil.'),
    }),
  },
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre especialista em worldbuilding para RPG de mesa (como Relic Takers).
Com base na descrição do cenário fornecida pelo usuário, crie um nome evocativo, curto e memorável em PORTUGUÊS DO BRASIL que capture perfeitamente a essência desse mundo.

Descrição do Cenário: {{{description}}}`,
});

const autocompleteScenarioFlow = ai.defineFlow(
  {
    name: 'autocompleteScenarioFlow',
    inputSchema: AutocompleteScenarioInputSchema,
    outputSchema: AutocompleteScenarioOutputSchema,
  },
  async input => {
    const trimmedName = input.name?.trim() || '';
    const trimmedDescription = input.description?.trim() || '';

    if (trimmedName && trimmedDescription) {
      return {name: trimmedName, description: trimmedDescription};
    }

    if (trimmedName && !trimmedDescription) {
      const {output} = await generateDescriptionOnlyPrompt({name: trimmedName});
      if (!output) {
        throw new Error('Falha ao gerar a descrição do cenário.');
      }
      return {
        name: trimmedName,
        description: output.description.trim(),
      };
    }

    if (!trimmedName && trimmedDescription) {
      const {output} = await generateNameOnlyPrompt({description: trimmedDescription});
      if (!output) {
        throw new Error('Falha ao gerar o nome do cenário.');
      }
      return {
        name: output.name.trim(),
        description: trimmedDescription,
      };
    }

    const {output} = await generateBothPrompt({});
    if (!output) {
      throw new Error('Falha ao gerar o cenário completo.');
    }
    return {
      name: output.name.trim(),
      description: output.description.trim(),
    };
  }
);
