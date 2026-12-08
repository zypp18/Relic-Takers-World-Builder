import { config } from 'dotenv';
config();

import '@/ai/flows/suggest-event-name.ts';
import '@/ai/flows/expand-scenario-description.ts';
import '@/ai/flows/generate-event-details.ts';
import '@/ai/flows/autocomplete-scenario.ts';
import '@/ai/flows/generate-batch-events.ts';
