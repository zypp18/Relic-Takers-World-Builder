'use server';

/**
 * @fileOverview Generates detailed information for a specific event type within a scenario.
 * Supports generating the event name in the same single AI call when omitted.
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

const GenerateEventDetailsInputSchema = z.object({
  eventType: EventTypeSchema.describe(
    'The type of event to generate details for.'
  ),
  eventName: z
    .string()
    .optional()
    .describe('Optional name of the event. If omitted or empty, generate a fitting name in title.'),
  eventDescription: z.string().describe('A brief description of the event.'),
  scenarioName: z.string().optional().describe('The name of the scenario.'),
  scenarioDescription: z.string().describe('A detailed description of the scenario.'),
  rank: z
    .enum(['F', 'E', 'D', 'C', 'B', 'A', 'S'])
    .describe('The rank of the event, which affects complexity and rewards.'),
});
export type GenerateEventDetailsInput = z.infer<typeof GenerateEventDetailsInputSchema>;

const GenerateEventDetailsPromptOutputSchema = z.object({
  title: z.string().describe('Nome evocativo do evento em Português do Brasil.'),
  description: z.string().describe('Descrição atmosférica e imersiva do ambiente imediato em texto corrido.'),
  details: z.string().describe('Detalhes específicos do evento em Markdown bem formatado.'),
});

const GenerateEventDetailsOutputSchema = GenerateEventDetailsPromptOutputSchema.extend({
  imageUrl: z.string().describe('URL da imagem relacionada ao evento.'),
});
export type GenerateEventDetailsOutput = z.infer<typeof GenerateEventDetailsOutputSchema>;

export async function generateEventDetails(
  input: GenerateEventDetailsInput
): Promise<GenerateEventDetailsOutput> {
  return generateEventDetailsFlow(input);
}

const generateEventDetailsPrompt = ai.definePrompt({
  name: 'generateEventDetailsPrompt',
  input: {schema: GenerateEventDetailsInputSchema},
  output: {schema: GenerateEventDetailsPromptOutputSchema},
  config: FAST_GEMINI_CONFIG,
  prompt: `Você é um mestre de jogo especialista em worldbuilding para jogos de RPG de mesa (como Relic Takers). Gere informações ricas e detalhadas sobre o evento abaixo em PORTUGUÊS DO BRASIL.

DADOS DO EVENTO:
{{#if scenarioName}}
- Nome do Cenário: {{{scenarioName}}}
{{/if}}
- Descrição do Cenário: {{{scenarioDescription}}}
- Tipo de Evento: {{{eventType}}}
- Nome do Evento: {{#if eventName}}{{{eventName}}}{{else}}(Deixado em branco — crie um nome criativo e marcante para o campo "title"){{/if}}
- Descrição Breve: {{#if eventDescription}}{{{eventDescription}}}{{else}}(Crie livremente com base no cenário){{/if}}
- Rank: {{{rank}}}

REGRAS DE FORMATAÇÃO (CRÍTICO):
1. Responda sempre em PORTUGUÊS DO BRASIL.
2. Em 'title': use o nome fornecido ou, se estiver em branco, crie um nome evocativo para o local/evento.
3. Em 'description': texto corrido e atmosférico (1 a 2 parágrafos) focando em vistas, sons e cheiros. Sem cabeçalhos ou listas.
4. Em 'details': use Markdown limpo. Nunca use negrito (**) em parágrafos inteiros, apenas em rótulos curtos (ex: "**Nome**: ..."). Comece CADA título (###) e CADA item de lista (*) em uma nova linha separada por linha em branco.

DIRETRIZES POR TIPO DE EVENTO (siga a seção correspondente a {{{eventType}}}):

- **Exploration**:
  ### Recursos
  Liste 2-3 recursos (* **Nome**: ... / **Quantidade**: ... / **Como Obter**: ... / **Ferramentas Necessárias**: ... / **Dificuldade**: ... / **Contratempos**: ...), pulando linha entre cada um.
  ### Pontos de Interesse
  2-3 locais interessantes usando subtítulos ou marcadores.

- **Wilderness**:
  ### Criaturas
  Lista com marcadores (* **Nome**: ... / **Comportamento**: ... / **Estatísticas**: Vitalidade, CA, Dano).
  ### Ameaças
  Outros perigos naturais do local.
  ### Tesouros Ocultos
  1-2 itens raros ou recompensas.

- **Enigma**:
  ### O Enigma
  Quebra-cabeça claro e criativo.
  ### Pistas
  2-3 pistas em lista (*).
  ### Solução
  Explicação clara da solução.
  ### Consequências
  Recompensas e penalidades.

- **Civilization**:
  ### População e Cultura
  Demografia e costumes.
  ### NPCs Importantes
  2-3 NPCs com Nome, Breve descrição e Segredo/Objetivo.
  ### Serviços e Comércio
  Estabelecimentos e recursos locais.
  ### Missões Secundárias
  2 missões curtas e envolventes.

- **Environmental Hazard**:
  ### O Perigo
  O risco ambiental e seus efeitos mecânicos/narrativos.
  ### Navegação Segura
  Como contornar ou atravessar com segurança.
  ### Recursos Únicos
  1-2 recursos especiais da área.

- **Dungeon**:
  ### Mapa Textual
  Distribuição simplificada das salas.
  ### Descrição das Salas
  Inimigos, armadilhas e tesouros em cada sala.
  ### Desafio Final
  Desafio principal e tesouro final.

- **Extreme Area**:
  ### O Chefe
  Aparência e lenda do chefe.
  ### Mecânicas da Luta
  Fases e ataques marcantes.
  ### Estatísticas Completas
  Vitalidade, CA, Resistências, Fraquezas e Ações.
  ### Recompensas
  Itens épicos obtidos.`,
});

const generateEventDetailsFlow = ai.defineFlow(
  {
    name: 'generateEventDetailsFlow',
    inputSchema: GenerateEventDetailsInputSchema,
    outputSchema: GenerateEventDetailsOutputSchema,
  },
  async input => {
    const {output} = await generateEventDetailsPrompt(input);

    if (!output) {
      throw new Error('Failed to generate event details.');
    }

    const title = output.title?.trim() || input.eventName?.trim() || 'Evento Desconhecido';
    const seed = encodeURIComponent(title.replace(/\s+/g, '-').toLowerCase());
    const imageUrl = `https://picsum.photos/seed/${seed}/1280/720`;

    return {
      ...output,
      title,
      imageUrl,
    };
  }
);
