import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const FAST_GEMINI_CONFIG = {
  thinkingConfig: {
    thinkingBudget: 0,
  },
} as const;

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.5-flash',
});
