'use client';
import React, { useState } from 'react';
import { useWorldBuilderStore, useHydratedStore } from '@/hooks/use-world-builder-store';
import { cn } from '@/lib/utils';
import { EVENT_TYPE_DETAILS } from '@/lib/constants';
import CreateEventDialog from '@/components/dialogs/create-event-dialog';
import EventDetailsDialog from '@/components/dialogs/event-details-dialog';
import BlockedCellDialog from '@/components/dialogs/blocked-cell-dialog';
import { X, LoaderCircle } from 'lucide-react';

interface OctagonProps {
  col: number;
  row: number;
}

export default function Octagon({ col, row }: OctagonProps) {
  const key = `${col},${row}`;
  const { selectCell, activeScenarioId } = useWorldBuilderStore();
  
  const isSelected = useHydratedStore(useWorldBuilderStore, state => state.selectedCell?.x === col && state.selectedCell?.y === row);
  const cell = useHydratedStore(useWorldBuilderStore, state => {
    const scenario = state.scenarios.find(s => s.id === state.activeScenarioId);
    return scenario?.grid[key];
  });
  
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectCell({ x: col, y: row });
    setDialogOpen(true);
  };
  
  const Icon = cell?.type === 'event' ? EVENT_TYPE_DETAILS[cell.event!.type].icon : null;

  const renderCellContent = () => {
    if (cell?.type === 'event') {
        if (!cell.event?.generatedDetails) {
            return <LoaderCircle className="h-8 w-8 text-primary-foreground animate-spin" />;
        }
        return Icon && <Icon className="h-10 w-10 text-primary-foreground group-hover:scale-110 transition-transform" />;
    }
    if (cell?.type === 'blocked') {
        return <X className="h-10 w-10 text-black" />;
    }
    return null;
  };
  
  const renderDialog = () => {
    if (!dialogOpen) return null;
    
    switch (cell?.type) {
        case 'event':
            return <EventDetailsDialog open={dialogOpen} onOpenChange={setDialogOpen} coords={{x: col, y: row}} />;
        case 'blocked':
            return <BlockedCellDialog open={dialogOpen} onOpenChange={setDialogOpen} coords={{x: col, y: row}} />;
        default:
            return <CreateEventDialog open={dialogOpen} onOpenChange={setDialogOpen} coords={{x: col, y: row}} />;
    }
  };

  return (
    <>
      <div
        className="group relative flex h-full w-full cursor-pointer items-center justify-center"
        onClick={handleClick}
        aria-label={`Grid cell ${col}, ${row}. Status: ${cell?.type || 'empty'}`}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-md">
          <polygon
            points="30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30"
            className={cn(
              "transition-colors duration-200",
              cell?.type === 'blocked' ? 'fill-red-500/80' : 
              cell?.type === 'event' ? 'fill-primary' : 
              'fill-card',
              isSelected ? 'stroke-accent stroke-[4px]' : 'stroke-border stroke-2',
              "group-hover:stroke-accent"
            )}
            strokeLinejoin="round"
          />
        </svg>
        <div className="relative z-10">{renderCellContent()}</div>
      </div>
      {isSelected && renderDialog()}
    </>
  );
}
