export type EventType =
  | 'Exploration'
  | 'Wilderness'
  | 'Enigma'
  | 'Civilization'
  | 'Environmental Hazard'
  | 'Dungeon'
  | 'Extreme Area';

export const EVENT_TYPES: EventType[] = [
  'Exploration',
  'Wilderness',
  'Enigma',
  'Civilization',
  'Environmental Hazard',
  'Dungeon',
  'Extreme Area',
];

export type EventRank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export const EVENT_RANKS: EventRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
export const EXTREME_EVENT_RANKS: EventRank[] = ['A', 'S'];

export interface GeneratedEventDetails {
  title: string;
  description: string;
  details: string; // AI-generated content based on event type
  imageUrl: string;
}

export interface Event {
  id: string;
  name: string;
  type: EventType;
  rank: EventRank;
  briefDescription: string;
  generatedDetails?: GeneratedEventDetails;
}

export interface GridCell {
  x: number;
  y: number;
  type: 'event' | 'blocked' | 'empty';
  event?: Event;
}

export type GridData = Record<string, GridCell>; // Key is `${x},${y}`

export interface Scenario {
  id: string;
  name: string;
  description: string;
  grid: GridData;
}
