'use client';

import React, { useEffect } from 'react';
import Header from '@/components/layout/header';
import AppSidebar from '@/components/layout/app-sidebar';
import WorldGrid from '@/components/grid/world-grid';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  const { activeScenarioId } = useWorldBuilderStore();
  
  useEffect(() => {
    // Mark hydration as complete to enable client-side only features
    useWorldBuilderStore.setState({ isHydrated: true });
  }, []);

  const activeScenario = useWorldBuilderStore(state => state.scenarios.find(s => s.id === state.activeScenarioId));

  return (
    <div className="flex h-screen w-screen bg-background text-foreground dark">
      <AppSidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-hidden">
          {activeScenario ? (
            <WorldGrid key={activeScenario.id} />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-8">
              <Card className="max-w-xl text-center">
                  <CardHeader>
                    <CardTitle className="font-headline text-3xl">Bem-vindo ao Relic Takers - Worldbuilder</CardTitle>
                    <CardDescription>
                      Crie seu primeiro cenário usando o botão "Criar Novo Cenário" à esquerda, ou carregue um projeto existente usando o botão de upload no topo.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Use a grade octogonal para construir seus mundos, adicione eventos, e deixe a IA dar vida às suas ideias.
                    </p>
                  </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
