'use client';

import React, { useCallback } from 'react';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { cn } from '@/lib/utils';
import { EVENT_TYPE_DETAILS } from '@/lib/constants';
import { X, LoaderCircle, Check } from 'lucide-react';

interface OctagonProps {
  col: number;
  row: number;
  onCellClick: (col: number, row: number, event: React.MouseEvent) => void;
}

const Octagon = React.memo(function Octagon({ col, row, onCellClick }: OctagonProps) {
  const key = `${col},${row}`;

  const isSelected = useWorldBuilderStore(
    useCallback(
      (state) => state.selectedCell?.x === col && state.selectedCell?.y === row,
      [col, row]
    )
  );

  const isMultiSelected = useWorldBuilderStore(
    useCallback((state) => Boolean(state.selectedCellKeys[key]), [key])
  );

  const cell = useWorldBuilderStore(
    useCallback(
      (state) => {
        const scenario = state.scenarios.find((s) => s.id === state.activeScenarioId);
        return scenario?.grid[key];
      },
      [key]
    )
  );

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCellClick(col, row, e);
  };

  const Icon =
    cell?.type === 'event' && cell.event
      ? EVENT_TYPE_DETAILS[cell.event.type].icon
      : null;

  const tooltip =
    cell?.type === 'event' && cell.event
      ? cell.event.generatedDetails
        ? `${cell.event.name} (${EVENT_TYPE_DETAILS[cell.event.type].label} • Rank ${cell.event.rank})`
        : 'Gerando evento com IA...'
      : cell?.type === 'blocked'
        ? 'Área bloqueada'
        : isMultiSelected
          ? `Célula (${col}, ${row}) selecionada — Ctrl + clique para remover`
          : `Célula (${col}, ${row}) — clique para criar evento ou Ctrl + clique para seleção múltipla`;

  let content: React.ReactNode = null;
  if (cell?.type === 'event') {
    if (!cell.event?.generatedDetails) {
      content = <LoaderCircle className="h-8 w-8 text-primary-foreground animate-spin" />;
    } else if (Icon) {
      content = (
        <Icon className="h-10 w-10 text-primary-foreground transition-transform duration-150 group-hover:scale-110" />
      );
    }
  } else if (cell?.type === 'blocked') {
    content = <X className="h-10 w-10 text-black" />;
  } else if (isMultiSelected) {
    content = (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm">
        <Check className="h-5 w-5 stroke-[2.5]" />
      </div>
    );
  }

  return (
    <div
      className="group relative flex h-full w-full cursor-pointer select-none items-center justify-center"
      style={{ contain: 'layout style paint' }}
      onClick={handleClick}
      title={tooltip}
      aria-label={`Grid cell ${col}, ${row}. Status: ${cell?.type || 'empty'}`}
      aria-selected={isMultiSelected || isSelected}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full pointer-events-none">
        <polygon
          points="30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30"
          className={cn(
            'transition-colors duration-150',
            cell?.type === 'blocked'
              ? 'fill-red-500/80'
              : cell?.type === 'event'
                ? 'fill-primary'
                : isMultiSelected
                  ? 'fill-accent/25'
                  : 'fill-card',
            isMultiSelected
              ? 'stroke-accent stroke-[4px]'
              : isSelected
                ? 'stroke-accent stroke-[4px]'
                : 'stroke-border stroke-2',
            'group-hover:stroke-accent'
          )}
          strokeLinejoin="round"
        />
      </svg>
      <div className="relative z-10 pointer-events-none">{content}</div>
    </div>
  );
});

export default Octagon;
