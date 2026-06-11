'use client';
import { create } from 'zustand';
import type { Scenario, GridCell, Event, EventType, EventRank } from '@/lib/types';
import { expandScenarioDescription } from '@/ai/flows/expand-scenario-description';
import { suggestEventName } from '@/ai/flows/suggest-event-name';
import { generateEventDetails } from '@/ai/flows/generate-event-details';
import React from 'react';

interface WorldBuilderState {
  scenarios: Scenario[];
  activeScenarioId: string | null;
  selectedCell: { x: number; y: number } | null;
  isLoadingAI: boolean;
  isHydrated: boolean;
  addScenario: (name: string, description: string) => void;
  setActiveScenario: (id: string) => void;
  updateScenarioDescription: (id: string, description: string) => void;
  expandDescriptionWithAI: (scenarioId: string, briefDescription: string) => Promise<string | undefined>;
  selectCell: (coords: { x: number; y: number } | null) => void;
  updateCell: (coords: { x: number; y: number }, cellData: Partial<GridCell>) => void;
  deleteEvent: (coords: { x: number; y: number }) => void;
  createEvent: (coords: { x: number; y: number }, type: EventType, rank: EventRank, name: string, briefDescription: string) => Promise<void>;
  saveState: () => void;
  loadState: (file: File) => Promise<void>;
  setHydrated: (state: boolean) => void;
}

const getCellKey = (coords: { x: number; y: number }) => `${coords.x},${coords.y}`;

export const useWorldBuilderStore = create<WorldBuilderState>()(
  (set, get) => ({
    scenarios: [],
    activeScenarioId: null,
    selectedCell: null,
    isLoadingAI: false,
    isHydrated: false,
    setHydrated: (state) => set({ isHydrated: state }),

    addScenario: (name, description) => {
      const newScenario: Scenario = {
        id: crypto.randomUUID(),
        name,
        description,
        grid: {},
      };
      set(state => ({
        scenarios: [...state.scenarios, newScenario],
        activeScenarioId: newScenario.id,
      }));
    },
    
    setActiveScenario: (id) => {
      if (get().scenarios.some(s => s.id === id)) {
        set({ activeScenarioId: id, selectedCell: null });
      }
    },

    updateScenarioDescription: (id, description) => {
      set(state => ({
        scenarios: state.scenarios.map(s =>
          s.id === id ? { ...s, description } : s
        ),
      }));
    },
    
    expandDescriptionWithAI: async (scenarioId, briefDescription) => {
      set({ isLoadingAI: true });
      try {
        const result = await expandScenarioDescription({ briefDescription });
        if (scenarioId) {
            get().updateScenarioDescription(scenarioId, result.detailedNarrative);
        }
        return result.detailedNarrative;
      } catch (error) {
        console.error("AI description expansion failed:", error);
      } finally {
        set({ isLoadingAI: false });
      }
    },

    selectCell: (coords) => set({ selectedCell: coords }),

    updateCell: (coords, cellData) => {
      const activeScenarioId = get().activeScenarioId;
      if (!activeScenarioId) return;

      set(state => {
        const scenario = state.scenarios.find(s => s.id === activeScenarioId);
        if (!scenario) return state;

        const key = getCellKey(coords);
        const existingCell = scenario.grid[key] || { x: coords.x, y: coords.y, type: 'empty' };
        
        const updatedGrid = {
          ...scenario.grid,
          [key]: { ...existingCell, ...cellData },
        };

        return {
          scenarios: state.scenarios.map(s =>
            s.id === activeScenarioId ? { ...s, grid: updatedGrid } : s
          ),
        };
      });
    },

    deleteEvent: (coords) => {
        get().updateCell(coords, { type: 'empty', event: undefined });
    },

    createEvent: async (coords, type, rank, name, briefDescription) => {
      const activeScenarioId = get().activeScenarioId;
      const scenario = get().scenarios.find(s => s.id === activeScenarioId);
      if (!scenario) return;

      set({ isLoadingAI: true });
      const tempEvent: Event = {
          id: crypto.randomUUID(),
          name: name || 'Gerando...',
          type,
          rank,
          briefDescription,
      };
      get().updateCell(coords, { type: 'event', event: tempEvent });

      try {
        let eventName = name;
        if (!eventName) {
          const nameResult = await suggestEventName({ scenarioDescription: scenario.description, eventType: type });
          eventName = nameResult.eventName;
        }

        const detailsResult = await generateEventDetails({
          eventType: type,
          eventName,
          eventDescription: briefDescription,
          scenarioDescription: scenario.description,
          rank,
        });

        const finalEvent: Event = {
          ...tempEvent,
          name: eventName,
          generatedDetails: detailsResult,
        };
        get().updateCell(coords, { type: 'event', event: finalEvent });

      } catch (error) {
        console.error("AI event creation failed:", error);
        get().updateCell(coords, { type: 'empty', event: undefined });
      } finally {
        set({ isLoadingAI: false });
      }
    },

    saveState: () => {
        const { scenarios, activeScenarioId, selectedCell } = get();
        const stateToSave = { scenarios, activeScenarioId, selectedCell };
        const blob = new Blob([JSON.stringify(stateToSave, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relic-takers-world-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    loadState: (file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const json = JSON.parse(e.target?.result as string);
            if (json.scenarios && Array.isArray(json.scenarios)) {
              set({
                scenarios: json.scenarios,
                activeScenarioId: json.activeScenarioId || (json.scenarios.length > 0 ? json.scenarios[0].id : null),
                selectedCell: json.selectedCell || null,
              });
              resolve();
            } else {
              reject(new Error("Invalid file format."));
            }
          } catch (error) {
            reject(new Error("Failed to parse file."));
          }
        };
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsText(file);
      });
    },
  })
);

export function useHydratedStore<T, F>(
  store: (callback: (state: T) => unknown) => unknown,
  callback: (state: T) => F
): F | undefined {
  const result = store(callback) as F;
  const [data, setData] = React.useState<F>();
  const isHydrated = useWorldBuilderStore((s) => s.isHydrated);

  React.useEffect(() => {
    if (isHydrated) {
      setData(result);
    }
  }, [isHydrated, result]);

  return data;
}
