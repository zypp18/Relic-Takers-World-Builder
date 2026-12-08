'use client';

import React, { useState } from 'react';
import { PlusCircle, Map } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import NewScenarioDialog from '@/components/dialogs/new-scenario-dialog';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { cn } from '@/lib/utils';
import type { Scenario } from '@/lib/types';

export default function AppSidebar() {
  const [isNewScenarioOpen, setNewScenarioOpen] = useState(false);

  const activeScenarioId = useWorldBuilderStore((state) => state.activeScenarioId);
  const setActiveScenario = useWorldBuilderStore((state) => state.setActiveScenario);
  const scenarios = useWorldBuilderStore((state) => state.scenarios);

  return (
    <>
      <aside className="flex w-64 shrink-0 flex-col border-r bg-card">
        <div className="p-4">
          <Button className="w-full" onClick={() => setNewScenarioOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Criar Novo Cenário
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <nav className="flex flex-col gap-1 px-4 pb-4">
            {scenarios.map((scenario: Scenario) => (
              <Button
                key={scenario.id}
                variant="ghost"
                className={cn(
                  'justify-start',
                  activeScenarioId === scenario.id && 'bg-accent text-accent-foreground'
                )}
                onClick={() => setActiveScenario(scenario.id)}
              >
                <Map className="mr-2 h-4 w-4 shrink-0" />
                <span className="truncate">{scenario.name}</span>
              </Button>
            ))}
          </nav>
        </ScrollArea>
      </aside>
      <NewScenarioDialog open={isNewScenarioOpen} onOpenChange={setNewScenarioOpen} />
    </>
  );
}
