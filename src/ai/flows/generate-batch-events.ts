'use server';

/**
 * @fileOverview Generates complete RPG events (type, rank, name, brief description,
 * atmospheric description, and full Markdown details) for multiple grid cells at once
 * based on the scenario's name and description.
 */

import {ai, FAST_GEMINI_CONFIG} from '@/ai/genkit';
import {z} from 'genkit';

const EventTypeSchema = z.enum([
  'Exploration',
  'Wilderness',
  'Enigma',
  'Civilization',
  'Environmental Hazard',
  'Dungeon',
  'Extreme Area',
]);

const EventRankSchema = z.enum(['F', 'E', 'D', 'C', 'B', 'A', 'S']);

const CellCoordSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const GenerateBatchEventsInputSchema = z.object({
  scenarioName: z.string().describe('Nome do cenário atual.'),
  scenarioDescription: z.string().describe('Descrição completa do cenário atual.'),
  cells: z.array(CellCoordSchema).min(1).describe('Coordenadas das células selecionadas.'),
  existingEventNames: z
    .array(z.string())
    .optional()
    .describe('Nomes de eventos já existentes no mapa para evitar repetições.'),
});
export type GenerateBatchEventsInput = z.infer<typeof GenerateBatchEventsInputSchema>;

const GeneratedBatchEventItemPromptSchema = z.object({
  x: z.number().describe('Coordenada X da célula.'),
  y: z.number().describe('Coordenada Y da célula.'),
  type: EventTypeSchema.describe('Tipo de evento escolhido pela IA.'),
  rank: EventRankSchema.describe('Rank do evento (A ou S se for Extreme Area).'),
  name: z.string().describe('Nome evocativo e único do evento em Português do Brasil.'),
  briefDescription: z.string().describe('Resumo curto de 1 frase do evento.'),
  description: z.string().describe('Descrição atmosférica e imersiva do ambiente imediato em texto corrido.'),
  details: z.string().describe('Detalhes completos do evento em Markdown bem formatado.'),
});

const GenerateBatchEventsPromptOutputSchema = z.object({
  events: z.array(GeneratedBatchEventItemPromptSchema),
});

const GeneratedBatchEventItemSchema = GeneratedBatchEventItemPromptSchema.extend({
  imageUrl: z.string().describe('URL da imagem relacionada ao evento.'),
});
export type GeneratedBatchEventItem = z.infer<typeof GeneratedBatchEventItemSchema>;

const GenerateBatchEventsOutputSchema = z.object({
  events: z.array(GeneratedBatchEventItemSchema),
});
export type GenerateBatchEventsOutput = z.infer<typeof GenerateBatchEventsOutputSchema>;

export async function generateBatchEvents(
  input: GenerateBatchEventsInput
): Promise<GenerateBatchEventsOutput> {
  return generateBatchEventsFlow(input);
}

const generateBatchEventsPrompt = ai.definePrompt({
  name: 'generateBatchEventsPrompt',
  input: {
    schema: z.object({
      scenarioName: z.string(),
      scenarioDescription: z.string(),
      cellCount: z.number(),
      cellsList: z.string(),
      existingNamesText: z.string().optional(),
    }),
  },
  output: {schema: GenerateBatchEventsPromptOutputSchema},
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre de jogo especialista em worldbuilding para RPG de mesa (como Relic Takers).
Crie EXATAMENTE {{{cellCount}}} evento(s) único(s), criativo(s) e coeso(s) em PORTUGUÊS DO BRASIL, um para cada coordenada listada abaixo, baseando-se no NOME e na DESCRIÇÃO do cenário.

CENÁRIO:
- Nome: {{{scenarioName}}}
- Descrição: {{{scenarioDescription}}}
{{#if existingNamesText}}
- Eventos já existentes no mapa (NÃO repita estes nomes): {{{existingNamesText}}}
{{/if}}

CÉLULAS SELECIONADAS (gere exatamente um evento para cada coordenada x, y):
{{{cellsList}}}

REGRAS IMPORTANTES:
1. Varie os tipos de evento ("Exploration", "Wilderness", "Enigma", "Civilization", "Environmental Hazard", "Dungeon", "Extreme Area") e os ranks ("F", "E", "D", "C", "B", "A", "S") de forma coerente com o cenário e entre si.
2. REGRA DE RANK: Se escolher "Extreme Area", o rank DEVE ser obrigatoriamente "A" ou "S".
3. Cada evento deve ter nome único, descrição breve (1 frase), descrição atmosférica imersiva em texto corrido ("description", sem títulos/listas) e detalhes ricos em Markdown ("details").
4. Em "details": nunca use negrito (**) em parágrafos inteiros, apenas em rótulos curtos (ex: "**Nome**: ..."). Comece cada título (###) e cada item de lista (*) em uma nova linha separada por linha em branco.
5. Estruture "details" de acordo com o "type" escolhido para cada evento:
   - Exploration: ### Recursos (2 itens com Nome, Quantidade, Como Obter, Ferramentas Necessárias, Dificuldade, Contratempos) e ### Pontos de Interesse (2 locais).
   - Wilderness: ### Criaturas (Nome, Comportamento, Estatísticas: Vitalidade/CA/Dano), ### Ameaças e ### Tesouros Ocultos.
   - Enigma: ### O Enigma, ### Pistas (2-3 itens *), ### Solução e ### Consequências.
   - Civilization: ### População e Cultura, ### NPCs Importantes (2 NPCs com Nome, Descrição, Segredo/Objetivo), ### Serviços e Comércio e ### Missões Secundárias (2 missões).
   - Environmental Hazard: ### O Perigo, ### Navegação Segura e ### Recursos Únicos.
   - Dungeon: ### Mapa Textual, ### Descrição das Salas e ### Desafio Final.
   - Extreme Area: ### O Chefe, ### Mecânicas da Luta, ### Estatísticas Completas (Vitalidade, CA, Resistências, Fraquezas, Ações) e ### Recompensas.
6. Retorne exatamente um item em "events" para cada coordenada (x, y) fornecida, preservando os valores exatos de x e y.`,
});

const generateBatchEventsFlow = ai.defineFlow(
  {
    name: 'generateBatchEventsFlow',
    inputSchema: GenerateBatchEventsInputSchema,
    outputSchema: GenerateBatchEventsOutputSchema,
  },
  async input => {
    const cellsList = input.cells.map((c, idx) => `${idx + 1}. x=${c.x}, y=${c.y}`).join('\n');
    const existingNamesText =
      input.existingEventNames && input.existingEventNames.length > 0
        ? input.existingEventNames.slice(-40).join(', ')
        : undefined;

    const {output} = await generateBatchEventsPrompt({
      scenarioName: input.scenarioName,
      scenarioDescription: input.scenarioDescription,
      cellCount: input.cells.length,
      cellsList,
      existingNamesText,
    });

    if (!output || !output.events || output.events.length === 0) {
      throw new Error('Falha ao gerar eventos em lote com a IA.');
    }

    // Align generated events reliably to requested coordinates
    const byCoord = new Map<string, (typeof output.events)[number]>();
    for (const ev of output.events) {
      byCoord.set(`${ev.x},${ev.y}`, ev);
    }

    const usedFallbacks = new Set<number>();
    const normalizedEvents: GeneratedBatchEventItem[] = input.cells.map((cell, index) => {
      let item = byCoord.get(`${cell.x},${cell.y}`);
      if (!item) {
        // Fall back by positional index if LLM shifted coordinates slightly
        const candidate = output.events[index];
        if (candidate && !usedFallbacks.has(index)) {
          usedFallbacks.add(index);
          item = candidate;
        } else {
          const unusedIdx = output.events.findIndex((_, i) => !usedFallbacks.has(i));
          if (unusedIdx >= 0) {
            usedFallbacks.add(unusedIdx);
            item = output.events[unusedIdx];
          }
        }
      }

      if (!item) {
        throw new Error(`Evento não retornado para a célula (${cell.x}, ${cell.y}).`);
      }

      const rank =
        item.type === 'Extreme Area' && item.rank !== 'A' && item.rank !== 'S'
          ? 'A'
          : item.rank;

      const title = item.name?.trim() || 'Evento Misterioso';
      const seed = encodeURIComponent(title.replace(/\s+/g, '-').toLowerCase());

      return {
        ...item,
        x: cell.x,
        y: cell.y,
        rank,
        name: title,
        imageUrl: `https://picsum.photos/seed/${seed}/1280/720`,
      };
    });

    return {events: normalizedEvents};
  }
);
