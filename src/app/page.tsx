'use client';

import React, { useEffect } from 'react';
import Header from '@/components/layout/header';
import AppSidebar from '@/components/layout/app-sidebar';
import WorldGrid from '@/components/grid/world-grid';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  const activeScenarioId = useWorldBuilderStore(state => state.activeScenarioId);

  useEffect(() => {
    useWorldBuilderStore.setState({ isHydrated: true });
  }, []);

  return (
    <div className="flex h-screen w-screen bg-background text-foreground dark">
      <AppSidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-hidden">
          {activeScenarioId ? (
            <WorldGrid key={activeScenarioId} />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-8">
              <Card className="max-w-xl text-center">
                <CardHeader>
                  <CardTitle className="font-headline text-3xl">Bem-vindo ao Relic Takers - Worldbuilder</CardTitle>
                  <CardDescription>
                    Crie seu primeiro cenário usando o botão &quot;Criar Novo Cenário&quot; à esquerda, ou carregue um projeto existente usando o botão de upload no topo.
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
