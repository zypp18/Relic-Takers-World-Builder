'use client';

import React, { useRef } from 'react';
import { Save, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { useToast } from '@/hooks/use-toast';

export default function Header() {
  const saveState = useWorldBuilderStore((state) => state.saveState);
  const loadState = useWorldBuilderStore((state) => state.loadState);
  const hasScenarios = useWorldBuilderStore((state) => state.scenarios.length > 0);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        await loadState(file);
        toast({
          title: 'Sucesso!',
          description: 'Seu mundo foi carregado.',
        });
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Erro ao carregar',
          description: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
        });
      }
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-6">
      <h1 className="font-headline text-xl font-semibold">Relic Takers - Worldbuilder</h1>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={saveState} disabled={!hasScenarios}>
          <Save className="mr-2 h-4 w-4" />
          Salvar
        </Button>
        <Button variant="outline" onClick={handleLoadClick}>
          <Upload className="mr-2 h-4 w-4" />
          Carregar
        </Button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".json"
          className="hidden"
        />
      </div>
    </header>
  );
}
