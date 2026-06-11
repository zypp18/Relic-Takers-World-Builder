'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Octagon from './octagon';
import { cn } from '@/lib/utils';

const CELL_SIZE = 128;
const GRID_GAP = 8;
const RENDER_BUFFER = 2;

export default function WorldGrid() {
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ width: 0, height: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const updateView = useCallback(() => {
    if (gridContainerRef.current) {
      const { width, height } = gridContainerRef.current.getBoundingClientRect();
      setView({ width, height });
    }
  }, []);

  useEffect(() => {
    updateView();
    const currentRef = gridContainerRef.current;
    const resizeObserver = new ResizeObserver(updateView);
    if (currentRef) {
      resizeObserver.observe(currentRef);
    }
    return () => {
      if (currentRef) {
        resizeObserver.unobserve(currentRef);
      }
    };
  }, [updateView]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      e.preventDefault();
      setOffset({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const renderCells = () => {
    const cells = [];
    const totalCellSize = CELL_SIZE + GRID_GAP;
    
    const startCol = Math.floor(-offset.x / totalCellSize) - RENDER_BUFFER;
    const endCol = Math.floor((-offset.x + view.width) / totalCellSize) + RENDER_BUFFER;
    const startRow = Math.floor(-offset.y / totalCellSize) - RENDER_BUFFER;
    const endRow = Math.floor((-offset.y + view.height) / totalCellSize) + RENDER_BUFFER;

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const x = col * totalCellSize;
        const y = row * totalCellSize;

        cells.push(
          <div
            key={`${col},${row}`}
            style={{
              position: 'absolute',
              transform: `translate(${x}px, ${y}px)`,
              width: `${CELL_SIZE}px`,
              height: `${CELL_SIZE}px`,
            }}
          >
            <Octagon col={col} row={row} />
          </div>
        );
      }
    }
    return cells;
  };

  return (
    <div
      ref={gridContainerRef}
      className={cn(
        'h-full w-full overflow-hidden relative',
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      )}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div
        className="absolute"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      >
        {view.width > 0 && renderCells()}
      </div>
    </div>
  );
}
