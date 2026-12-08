'use client';
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import type { Scenario, GridCell, Event, EventType, EventRank } from '@/lib/types';
import { expandScenarioDescription } from '@/ai/flows/expand-scenario-description';
import { generateEventDetails } from '@/ai/flows/generate-event-details';
import { generateBatchEvents } from '@/ai/flows/generate-batch-events';

export interface CellCoords {
  x: number;
  y: number;
}

interface CellUpdate {
  coords: CellCoords;
  cellData: Partial<GridCell>;
}

interface BatchGenerationResult {
  succeeded: number;
  failed: number;
}

interface WorldBuilderState {
  scenarios: Scenario[];
  activeScenarioId: string | null;
  selectedCell: CellCoords | null;
  selectedCells: CellCoords[];
  selectedCellKeys: Record<string, true>;
  activeAIRequests: number;
  isLoadingAI: boolean;
  isHydrated: boolean;
  addScenario: (name: string, description: string) => void;
  setActiveScenario: (id: string) => void;
  updateScenarioDescription: (id: string, description: string) => void;
  expandDescriptionWithAI: (
    scenarioId: string,
    briefDescription: string,
    scenarioName?: string
  ) => Promise<string | undefined>;
  selectCell: (coords: CellCoords | null) => void;
  toggleCellSelection: (coords: CellCoords) => boolean;
  clearCellSelection: () => void;
  updateCell: (coords: CellCoords, cellData: Partial<GridCell>, scenarioId?: string) => void;
  updateCells: (updates: CellUpdate[], scenarioId?: string) => void;
  deleteEvent: (coords: CellCoords) => void;
  createEvent: (
    coords: CellCoords,
    type: EventType,
    rank: EventRank,
    name: string,
    briefDescription: string
  ) => Promise<boolean>;
  generateEventsForCells: (coordsList: CellCoords[]) => Promise<BatchGenerationResult>;
  saveState: () => void;
  loadState: (file: File) => Promise<void>;
  setHydrated: (state: boolean) => void;
}

const BATCH_CHUNK_SIZE = 4;
const STORAGE_KEY = 'relic-takers-world-builder-storage';

const getCellKey = (coords: CellCoords) => `${coords.x},${coords.y}`;

/**
 * Strips incomplete in-flight AI placeholder events so reloading the browser
 * never leaves cells permanently stuck in a loading spinner state.
 */
function sanitizeScenariosForStorage(scenarios: Scenario[]): Scenario[] {
  return scenarios.map((scenario) => {
    let changed = false;
    const cleanedGrid: Record<string, GridCell> = {};

    for (const [key, cell] of Object.entries(scenario.grid)) {
      if (cell.type === 'event' && !cell.event?.generatedDetails) {
        changed = true;
        continue;
      }
      if (cell.type === 'empty') {
        changed = true;
        continue;
      }
      cleanedGrid[key] = cell;
    }

    return changed ? { ...scenario, grid: cleanedGrid } : scenario;
  });
}

const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch (error) {
      console.warn('Falha ao salvar estado no localStorage:', error);
    }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore storage errors
    }
  },
};

export const useWorldBuilderStore = create<WorldBuilderState>()(
  persist(
    (set, get) => ({
      scenarios: [],
      activeScenarioId: null,
      selectedCell: null,
      selectedCells: [],
      selectedCellKeys: {},
      activeAIRequests: 0,
      isLoadingAI: false,
      isHydrated: false,

      setHydrated: (state) => set({ isHydrated: state }),

      addScenario: (name, description) => {
        const newScenario: Scenario = {
          id: crypto.randomUUID(),
          name: name.trim(),
          description: description.trim(),
          grid: {},
        };
        set((state) => ({
          scenarios: [...state.scenarios, newScenario],
          activeScenarioId: newScenario.id,
          selectedCell: null,
          selectedCells: [],
          selectedCellKeys: {},
        }));
      },

      setActiveScenario: (id) => {
        if (get().scenarios.some((s) => s.id === id)) {
          set({
            activeScenarioId: id,
            selectedCell: null,
            selectedCells: [],
            selectedCellKeys: {},
          });
        }
      },

      updateScenarioDescription: (id, description) => {
        set((state) => ({
          scenarios: state.scenarios.map((s) =>
            s.id === id ? { ...s, description } : s
          ),
        }));
      },

      expandDescriptionWithAI: async (scenarioId, briefDescription, scenarioName) => {
        set((state) => ({
          activeAIRequests: state.activeAIRequests + 1,
          isLoadingAI: true,
        }));
        try {
          const result = await expandScenarioDescription({
            briefDescription,
            scenarioName: scenarioName?.trim() || undefined,
          });
          if (scenarioId) {
            get().updateScenarioDescription(scenarioId, result.detailedNarrative);
          }
          return result.detailedNarrative;
        } catch (error) {
          console.error('AI description expansion failed:', error);
          return undefined;
        } finally {
          set((state) => {
            const next = Math.max(0, state.activeAIRequests - 1);
            return { activeAIRequests: next, isLoadingAI: next > 0 };
          });
        }
      },

      selectCell: (coords) => set({ selectedCell: coords }),

      toggleCellSelection: (coords) => {
        const state = get();
        const scenario = state.scenarios.find((s) => s.id === state.activeScenarioId);
        if (!scenario) return false;

        const key = getCellKey(coords);
        const existingCell = scenario.grid[key];
        // Only allow selecting empty cells for batch event generation
        if (existingCell && existingCell.type !== 'empty') {
          return false;
        }

        if (state.selectedCellKeys[key]) {
          const nextKeys = { ...state.selectedCellKeys };
          delete nextKeys[key];
          set({
            selectedCellKeys: nextKeys,
            selectedCells: state.selectedCells.filter(
              (c) => c.x !== coords.x || c.y !== coords.y
            ),
          });
        } else {
          set({
            selectedCellKeys: { ...state.selectedCellKeys, [key]: true },
            selectedCells: [...state.selectedCells, coords],
          });
        }
        return true;
      },

      clearCellSelection: () => set({ selectedCells: [], selectedCellKeys: {} }),

      updateCell: (coords, cellData, scenarioId) => {
        get().updateCells([{ coords, cellData }], scenarioId);
      },

      updateCells: (updates, scenarioId) => {
        const targetScenarioId = scenarioId ?? get().activeScenarioId;
        if (!targetScenarioId || updates.length === 0) return;

        set((state) => {
          const scenarioIndex = state.scenarios.findIndex((s) => s.id === targetScenarioId);
          if (scenarioIndex === -1) return state;

          const scenario = state.scenarios[scenarioIndex];
          const updatedGrid = { ...scenario.grid };

          for (const { coords, cellData } of updates) {
            const key = getCellKey(coords);
            const existingCell = updatedGrid[key] || {
              x: coords.x,
              y: coords.y,
              type: 'empty' as const,
            };
            const merged = { ...existingCell, ...cellData };
            if (merged.type === 'empty') {
              delete updatedGrid[key];
            } else {
              updatedGrid[key] = merged;
            }
          }

          const nextScenarios = [...state.scenarios];
          nextScenarios[scenarioIndex] = { ...scenario, grid: updatedGrid };

          return { scenarios: nextScenarios };
        });
      },

      deleteEvent: (coords) => {
        get().updateCell(coords, { type: 'empty', event: undefined });
      },

      createEvent: async (coords, type, rank, name, briefDescription) => {
        const scenarioId = get().activeScenarioId;
        const scenario = get().scenarios.find((s) => s.id === scenarioId);
        if (!scenario || !scenarioId) return false;

        set((state) => ({
          activeAIRequests: state.activeAIRequests + 1,
          isLoadingAI: true,
        }));

        const trimmedName = name.trim();
        const tempEvent: Event = {
          id: crypto.randomUUID(),
          name: trimmedName || 'Gerando...',
          type,
          rank,
          briefDescription,
        };
        get().updateCell(coords, { type: 'event', event: tempEvent }, scenarioId);

        try {
          const detailsResult = await generateEventDetails({
            eventType: type,
            eventName: trimmedName || undefined,
            eventDescription: briefDescription,
            scenarioName: scenario.name,
            scenarioDescription: scenario.description,
            rank,
          });

          const finalEvent: Event = {
            ...tempEvent,
            name: trimmedName || detailsResult.title,
            generatedDetails: detailsResult,
          };
          get().updateCell(coords, { type: 'event', event: finalEvent }, scenarioId);
          return true;
        } catch (error) {
          console.error('AI event creation failed:', error);
          get().updateCell(coords, { type: 'empty', event: undefined }, scenarioId);
          return false;
        } finally {
          set((state) => {
            const next = Math.max(0, state.activeAIRequests - 1);
            return { activeAIRequests: next, isLoadingAI: next > 0 };
          });
        }
      },

      generateEventsForCells: async (coordsList) => {
        const scenarioId = get().activeScenarioId;
        const scenario = get().scenarios.find((s) => s.id === scenarioId);
        if (!scenario || !scenarioId || coordsList.length === 0) {
          return { succeeded: 0, failed: 0 };
        }

        const seen = new Set<string>();
        const validCoords: CellCoords[] = [];
        for (const coords of coordsList) {
          const key = getCellKey(coords);
          if (seen.has(key)) continue;
          seen.add(key);
          const cell = scenario.grid[key];
          if (!cell || cell.type === 'empty') {
            validCoords.push(coords);
          }
        }

        if (validCoords.length === 0) {
          get().clearCellSelection();
          return { succeeded: 0, failed: 0 };
        }

        const existingEventNames = Object.values(scenario.grid)
          .filter((c) => c.type === 'event' && c.event?.name && c.event.generatedDetails)
          .map((c) => c.event!.name);

        set((state) => ({
          selectedCells: [],
          selectedCellKeys: {},
          activeAIRequests: state.activeAIRequests + 1,
          isLoadingAI: true,
        }));

        const placeholderMap = new Map<string, string>();
        const placeholderUpdates: CellUpdate[] = validCoords.map((coords) => {
          const id = crypto.randomUUID();
          placeholderMap.set(getCellKey(coords), id);
          return {
            coords,
            cellData: {
              type: 'event',
              event: {
                id,
                name: 'Gerando...',
                type: 'Exploration',
                rank: 'F',
                briefDescription: '',
              },
            },
          };
        });
        get().updateCells(placeholderUpdates, scenarioId);

        const chunks: CellCoords[][] = [];
        for (let i = 0; i < validCoords.length; i += BATCH_CHUNK_SIZE) {
          chunks.push(validCoords.slice(i, i + BATCH_CHUNK_SIZE));
        }

        let succeeded = 0;
        let failed = 0;

        try {
          await Promise.all(
            chunks.map(async (chunk) => {
              try {
                const response = await generateBatchEvents({
                  scenarioName: scenario.name,
                  scenarioDescription: scenario.description,
                  cells: chunk,
                  existingEventNames,
                });

                const completedUpdates: CellUpdate[] = response.events.map((item) => {
                  const key = getCellKey({ x: item.x, y: item.y });
                  const eventId = placeholderMap.get(key) || crypto.randomUUID();
                  return {
                    coords: { x: item.x, y: item.y },
                    cellData: {
                      type: 'event',
                      event: {
                        id: eventId,
                        name: item.name,
                        type: item.type,
                        rank: item.rank,
                        briefDescription: item.briefDescription,
                        generatedDetails: {
                          title: item.name,
                          description: item.description,
                          details: item.details,
                          imageUrl: item.imageUrl,
                        },
                      },
                    },
                  };
                });

                get().updateCells(completedUpdates, scenarioId);
                succeeded += completedUpdates.length;
              } catch (chunkError) {
                console.error('Batch event generation chunk failed:', chunkError);
                const revertUpdates: CellUpdate[] = chunk.map((coords) => ({
                  coords,
                  cellData: { type: 'empty', event: undefined },
                }));
                get().updateCells(revertUpdates, scenarioId);
                failed += chunk.length;
              }
            })
          );
        } finally {
          set((state) => {
            const next = Math.max(0, state.activeAIRequests - 1);
            return { activeAIRequests: next, isLoadingAI: next > 0 };
          });
        }

        return { succeeded, failed };
      },

      saveState: () => {
        const { scenarios, activeScenarioId, selectedCell } = get();
        const stateToSave = {
          scenarios: sanitizeScenariosForStorage(scenarios),
          activeScenarioId,
          selectedCell,
        };
        const blob = new Blob([JSON.stringify(stateToSave, null, 2)], {
          type: 'application/json',
        });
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
                const cleaned = sanitizeScenariosForStorage(json.scenarios);
                set({
                  scenarios: cleaned,
                  activeScenarioId:
                    json.activeScenarioId ||
                    (cleaned.length > 0 ? cleaned[0].id : null),
                  selectedCell: json.selectedCell || null,
                  selectedCells: [],
                  selectedCellKeys: {},
                });
                resolve();
              } else {
                reject(new Error('Invalid file format.'));
              }
            } catch {
              reject(new Error('Failed to parse file.'));
            }
          };
          reader.onerror = () => reject(new Error('Failed to read file.'));
          reader.readAsText(file);
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      skipHydration: true,
      partialize: (state) => ({
        scenarios: sanitizeScenariosForStorage(state.scenarios),
        activeScenarioId: state.activeScenarioId,
        selectedCell: state.selectedCell,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Ensure activeScenarioId still points to an existing scenario
          if (
            state.activeScenarioId &&
            !state.scenarios.some((s) => s.id === state.activeScenarioId)
          ) {
            state.activeScenarioId = state.scenarios[0]?.id ?? null;
          }
          state.setHydrated(true);
        }
      },
    }
  )
);

export function useHydratedStore<T, F>(
  store: (callback: (state: T) => unknown) => unknown,
  callback: (state: T) => F
): F | undefined {
  const result = store(callback) as F;
  const isHydrated = useWorldBuilderStore((s) => s.isHydrated);
  return isHydrated ? result : undefined;
}

