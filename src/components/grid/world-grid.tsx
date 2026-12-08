'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Octagon from './octagon';
import { cn } from '@/lib/utils';
import { useWorldBuilderStore, type CellCoords } from '@/hooks/use-world-builder-store';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, X, MousePointerClick, ZoomIn, ZoomOut } from 'lucide-react';

const CreateEventDialog = dynamic(() => import('@/components/dialogs/create-event-dialog'), {
  ssr: false,
});
const EventDetailsDialog = dynamic(() => import('@/components/dialogs/event-details-dialog'), {
  ssr: false,
});
const BlockedCellDialog = dynamic(() => import('@/components/dialogs/blocked-cell-dialog'), {
  ssr: false,
});

const CELL_SIZE = 128;
const GRID_GAP = 8;
const TOTAL_CELL_SIZE = CELL_SIZE + GRID_GAP;
const RENDER_BUFFER = 2;
const DRAG_THRESHOLD_PX = 5;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.0;
const DEFAULT_ZOOM = 1;
const ZOOM_BUTTON_FACTOR = 1.2;

interface VisibleRange {
  startCol: number;
  endCol: number;
  startRow: number;
  endRow: number;
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function computeVisibleRange(
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  zoom: number
): VisibleRange {
  const buffer = zoom < 0.7 ? 1 : RENDER_BUFFER;
  const worldLeft = -offsetX / zoom;
  const worldRight = (-offsetX + width) / zoom;
  const worldTop = -offsetY / zoom;
  const worldBottom = (-offsetY + height) / zoom;

  return {
    startCol: Math.floor(worldLeft / TOTAL_CELL_SIZE) - buffer,
    endCol: Math.floor(worldRight / TOTAL_CELL_SIZE) + buffer,
    startRow: Math.floor(worldTop / TOTAL_CELL_SIZE) - buffer,
    endRow: Math.floor(worldBottom / TOTAL_CELL_SIZE) + buffer,
  };
}

export default function WorldGrid() {
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const gridLayerRef = useRef<HTMLDivElement>(null);
  const viewSizeRef = useRef({ width: 0, height: 0 });
  const offsetRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(DEFAULT_ZOOM);
  const dragStartRef = useRef({ clientX: 0, clientY: 0, originX: 0, originY: 0 });
  const isPointerDownRef = useRef(false);
  const didDragRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);

  const [visibleRange, setVisibleRange] = useState<VisibleRange | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [dialogCell, setDialogCell] = useState<CellCoords | null>(null);

  const selectCell = useWorldBuilderStore((state) => state.selectCell);
  const toggleCellSelection = useWorldBuilderStore((state) => state.toggleCellSelection);
  const clearCellSelection = useWorldBuilderStore((state) => state.clearCellSelection);
  const generateEventsForCells = useWorldBuilderStore((state) => state.generateEventsForCells);
  const selectedCells = useWorldBuilderStore((state) => state.selectedCells);
  const activeScenarioName = useWorldBuilderStore(
    (state) => state.scenarios.find((s) => s.id === state.activeScenarioId)?.name ?? ''
  );

  const dialogCellType = useWorldBuilderStore(
    useCallback(
      (state) => {
        if (!dialogCell) return null;
        const scenario = state.scenarios.find((s) => s.id === state.activeScenarioId);
        return scenario?.grid[`${dialogCell.x},${dialogCell.y}`]?.type ?? 'empty';
      },
      [dialogCell]
    )
  );

  const { toast } = useToast();

  const applyTransform = useCallback(() => {
    if (gridLayerRef.current) {
      gridLayerRef.current.style.transform = `translate3d(${offsetRef.current.x}px, ${offsetRef.current.y}px, 0) scale(${zoomRef.current})`;
    }
  }, []);

  const syncVisibleRange = useCallback(() => {
    const { width, height } = viewSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const next = computeVisibleRange(
      offsetRef.current.x,
      offsetRef.current.y,
      width,
      height,
      zoomRef.current
    );

    setVisibleRange((prev) => {
      if (
        prev &&
        prev.startCol === next.startCol &&
        prev.endCol === next.endCol &&
        prev.startRow === next.startRow &&
        prev.endRow === next.endRow
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const scheduleRenderUpdate = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      applyTransform();
      syncVisibleRange();
      const nextPercent = Math.round(zoomRef.current * 100);
      setZoomPercent((prev) => (prev === nextPercent ? prev : nextPercent));
    });
  }, [applyTransform, syncVisibleRange]);

  const zoomAtPoint = useCallback(
    (targetZoom: number, pointX: number, pointY: number) => {
      const prevZoom = zoomRef.current;
      const nextZoom = clampZoom(targetZoom);
      if (Math.abs(nextZoom - prevZoom) < 0.0001) return;

      // Keep the world coordinate under (pointX, pointY) fixed on screen
      const worldX = (pointX - offsetRef.current.x) / prevZoom;
      const worldY = (pointY - offsetRef.current.y) / prevZoom;

      zoomRef.current = nextZoom;
      offsetRef.current = {
        x: pointX - worldX * nextZoom,
        y: pointY - worldY * nextZoom,
      };

      scheduleRenderUpdate();
    },
    [scheduleRenderUpdate]
  );

  const handleZoomByButton = useCallback(
    (targetZoom: number) => {
      const { width, height } = viewSizeRef.current;
      zoomAtPoint(targetZoom, width / 2, height / 2);
    },
    [zoomAtPoint]
  );

  useEffect(() => {
    const container = gridContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      viewSizeRef.current = { width: rect.width, height: rect.height };
      syncVisibleRange();
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      const pointX = e.clientX - rect.left;
      const pointY = e.clientY - rect.top;

      const normalizedDelta =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
            ? e.deltaY * 400
            : e.deltaY;

      const clampedDelta = Math.max(-240, Math.min(240, normalizedDelta));
      const zoomFactor = Math.exp(-clampedDelta * 0.0015);
      zoomAtPoint(zoomRef.current * zoomFactor, pointX, pointY);
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      resizeObserver.disconnect();
      container.removeEventListener('wheel', handleWheel);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [syncVisibleRange, zoomAtPoint]);

  // Allow pressing Escape to clear multi-cell selection
  useEffect(() => {
    if (selectedCells.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearCellSelection();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCells.length, clearCellSelection]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    isPointerDownRef.current = true;
    didDragRef.current = false;
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: offsetRef.current.x,
      originY: offsetRef.current.y,
    };

    const handleWindowMouseMove = (moveEvent: MouseEvent) => {
      if (!isPointerDownRef.current) return;
      const dx = moveEvent.clientX - dragStartRef.current.clientX;
      const dy = moveEvent.clientY - dragStartRef.current.clientY;

      if (!didDragRef.current && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        didDragRef.current = true;
        setIsDragging(true);
      }

      if (didDragRef.current) {
        moveEvent.preventDefault();
        offsetRef.current = {
          x: dragStartRef.current.originX + dx,
          y: dragStartRef.current.originY + dy,
        };
        scheduleRenderUpdate();
      }
    };

    const handleWindowMouseUp = () => {
      isPointerDownRef.current = false;
      setIsDragging(false);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
  };

  const handleCellClick = useCallback(
    (col: number, row: number, e: React.MouseEvent) => {
      if (didDragRef.current) return;

      if (e.ctrlKey || e.metaKey) {
        const toggled = toggleCellSelection({ x: col, y: row });
        if (!toggled) {
          toast({
            title: 'Célula indisponível',
            description: 'Apenas células vazias podem ser selecionadas para geração em lote.',
          });
        }
        return;
      }

      if (useWorldBuilderStore.getState().selectedCells.length > 0) {
        clearCellSelection();
      }
      selectCell({ x: col, y: row });
      setDialogCell({ x: col, y: row });
    },
    [toggleCellSelection, clearCellSelection, selectCell, toast]
  );

  const handleBatchGenerate = useCallback(async () => {
    const targets = useWorldBuilderStore.getState().selectedCells;
    if (targets.length === 0) return;

    const count = targets.length;
    toast({
      title: `Gerando ${count} ${count === 1 ? 'evento' : 'eventos'} com IA`,
      description: `A IA está criando ${count === 1 ? 'um evento completo' : `${count} eventos completos`} com base no cenário "${activeScenarioName}".`,
    });

    const result = await generateEventsForCells(targets);

    if (result.succeeded > 0 && result.failed === 0) {
      toast({
        title: 'Eventos gerados!',
        description: `${result.succeeded} ${result.succeeded === 1 ? 'evento foi criado' : 'eventos foram criados'} com sucesso.`,
      });
    } else if (result.succeeded > 0 && result.failed > 0) {
      toast({
        variant: 'destructive',
        title: 'Geração parcialmente concluída',
        description: `${result.succeeded} criado(s), mas ${result.failed} falharam. Tente novamente nas células restantes.`,
      });
    } else if (result.failed > 0) {
      toast({
        variant: 'destructive',
        title: 'Erro ao gerar eventos',
        description: 'Não foi possível gerar os eventos com a IA. Tente novamente.',
      });
    }
  }, [activeScenarioName, generateEventsForCells, toast]);

  const handleDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDialogCell(null);
    }
  }, []);

  const cells = useMemo(() => {
    if (!visibleRange) return null;
    const list: React.ReactNode[] = [];
    for (let row = visibleRange.startRow; row <= visibleRange.endRow; row++) {
      for (let col = visibleRange.startCol; col <= visibleRange.endCol; col++) {
        const x = col * TOTAL_CELL_SIZE;
        const y = row * TOTAL_CELL_SIZE;
        list.push(
          <div
            key={`${col},${row}`}
            style={{
              position: 'absolute',
              transform: `translate3d(${x}px, ${y}px, 0)`,
              width: `${CELL_SIZE}px`,
              height: `${CELL_SIZE}px`,
            }}
          >
            <Octagon col={col} row={row} onCellClick={handleCellClick} />
          </div>
        );
      }
    }
    return list;
  }, [visibleRange, handleCellClick]);

  return (
    <div
      ref={gridContainerRef}
      className={cn(
        'h-full w-full overflow-hidden relative select-none',
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      )}
      onMouseDown={handleMouseDown}
    >
      <div
        ref={gridLayerRef}
        className="absolute will-change-transform"
        style={{
          transformOrigin: '0 0',
          transform: `translate3d(${offsetRef.current.x}px, ${offsetRef.current.y}px, 0) scale(${zoomRef.current})`,
        }}
      >
        {cells}
      </div>

      {/* Subtle hint pill in the top-left corner */}
      <div
        className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full border bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm backdrop-blur-sm"
      >
        <MousePointerClick className="h-3.5 w-3.5 text-accent" />
        <span>Ctrl + clique: seleção múltipla • Scroll: zoom</span>
      </div>

      {/* Compact zoom controls in the bottom-right corner */}
      <div
        className="absolute bottom-6 right-6 z-20 flex items-center gap-1 rounded-lg border bg-card/95 p-1 shadow-md backdrop-blur-md"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8"
          onClick={() => handleZoomByButton(zoomRef.current / ZOOM_BUTTON_FACTOR)}
          disabled={zoomPercent <= Math.round(MIN_ZOOM * 100)}
          title="Diminuir zoom"
        >
          <ZoomOut className="h-4 w-4" />
          <span className="sr-only">Diminuir zoom</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 min-w-[52px] px-2 text-xs font-medium tabular-nums"
          onClick={() => handleZoomByButton(DEFAULT_ZOOM)}
          title="Resetar zoom para 100%"
        >
          {zoomPercent}%
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8"
          onClick={() => handleZoomByButton(zoomRef.current * ZOOM_BUTTON_FACTOR)}
          disabled={zoomPercent >= Math.round(MAX_ZOOM * 100)}
          title="Aumentar zoom"
        >
          <ZoomIn className="h-4 w-4" />
          <span className="sr-only">Aumentar zoom</span>
        </Button>
      </div>

      {/* Floating action bar when cells are multi-selected */}
      {selectedCells.length > 0 && (
        <div
          className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border bg-card/95 px-4 py-2.5 shadow-lg backdrop-blur-md"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span className="text-sm font-medium">
            {selectedCells.length}{' '}
            {selectedCells.length === 1 ? 'célula selecionada' : 'células selecionadas'}
          </span>
          <Button size="sm" onClick={handleBatchGenerate}>
            <Sparkles className="mr-2 h-4 w-4" />
            Gerar Eventos com IA
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearCellSelection}
            title="Limpar seleção (Esc)"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Limpar seleção</span>
          </Button>
        </div>
      )}

      {/* Single lifted dialog instance instead of mounting dialog logic per cell */}
      {dialogCell && dialogCellType === 'event' && (
        <EventDetailsDialog
          open={true}
          onOpenChange={handleDialogOpenChange}
          coords={dialogCell}
        />
      )}
      {dialogCell && dialogCellType === 'blocked' && (
        <BlockedCellDialog
          open={true}
          onOpenChange={handleDialogOpenChange}
          coords={dialogCell}
        />
      )}
      {dialogCell && dialogCellType === 'empty' && (
        <CreateEventDialog
          open={true}
          onOpenChange={handleDialogOpenChange}
          coords={dialogCell}
        />
      )}
    </div>
  );
}
