import type { EventType } from './types';
import { Icons } from '@/components/icons';

export const EVENT_TYPE_DETAILS: {
  [key in EventType]: {
    symbol: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    description: string;
  };
} = {
  'Exploration': {
    symbol: '☉',
    icon: Icons.Exploration,
    label: 'Área de Exploração',
    description: 'Áreas para coletar recursos valiosos.',
  },
  'Wilderness': {
    symbol: '♆',
    icon: Icons.Wilderness,
    label: 'Área Selvagem',
    description: 'Áreas com criaturas perigosas e itens raros.',
  },
  'Enigma': {
    symbol: 'Σ',
    icon: Icons.Enigma,
    label: 'Área de Enigma',
    description: 'Áreas com puzzles que recompensam os jogadores.',
  },
  'Civilization': {
    symbol: 'λ',
    icon: Icons.Civilization,
    label: 'Área de Civilização',
    description: 'Cidades, vilarejos e áreas sociais.',
  },
  'Environmental Hazard': {
    symbol: 'φ',
    icon: Icons.EnvironmentalHazard,
    label: 'Área de Perigo Ambiental',
    description: 'Áreas com riscos ambientais a serem superados.',
  },
  'Dungeon': {
    symbol: '♅',
    icon: Icons.Dungeon,
    label: 'Área de Calabouço',
    description: 'Desafios opcionais com espólios valiosos.',
  },
  'Extreme Area': {
    symbol: 'Ψ',
    icon: Icons.Extreme,
    label: 'Área Extrema',
    description: 'Áreas de risco extremo com chefes.',
  },
};
