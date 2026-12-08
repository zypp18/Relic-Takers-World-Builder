'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { autocompleteScenario } from '@/ai/flows/autocomplete-scenario';
import { Pencil, LoaderCircle, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface NewScenarioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function NewScenarioDialog({ open, onOpenChange }: NewScenarioDialogProps) {
  const addScenario = useWorldBuilderStore((state) => state.addScenario);
  const expandDescriptionWithAI = useWorldBuilderStore((state) => state.expandDescriptionWithAI);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isAutoCompleting, setIsAutoCompleting] = useState(false);
  const [isExpanding, setIsExpanding] = useState(false);
  const { toast } = useToast();

  const isBusy = isAutoCompleting || isExpanding;

  const handleCreate = () => {
    if (name.trim() && description.trim()) {
      addScenario(name, description);
      setName('');
      setDescription('');
      onOpenChange(false);
    } else {
      toast({
        variant: 'destructive',
        title: 'Campos incompletos',
        description: 'Por favor, preencha o nome e a descrição do cenário (ou use "Auto-Completar com IA").',
      });
    }
  };

  const handleAutoComplete = async () => {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (trimmedName && trimmedDescription) {
      toast({
        title: 'Campos já preenchidos',
        description: 'Deixe algum campo em branco para a IA preencher, ou clique no ícone de lápis para expandir a descrição.',
      });
      return;
    }

    setIsAutoCompleting(true);
    try {
      const result = await autocompleteScenario({
        name: trimmedName || undefined,
        description: trimmedDescription || undefined,
      });

      if (!trimmedName && result.name) {
        setName(result.name);
      }
      if (!trimmedDescription && result.description) {
        setDescription(result.description);
      }

      if (!trimmedName && !trimmedDescription) {
        toast({
          title: 'Cenário criado com IA',
          description: 'Nome e descrição foram gerados do zero.',
        });
      } else if (!trimmedName) {
        toast({
          title: 'Nome preenchido com IA',
          description: 'A IA sugeriu um nome com base na sua descrição.',
        });
      } else {
        toast({
          title: 'Descrição preenchida com IA',
          description: 'A IA criou uma descrição com base no nome informado.',
        });
      }
    } catch (error) {
      console.error('AI scenario autocomplete failed:', error);
      toast({
        variant: 'destructive',
        title: 'Erro de IA',
        description: 'Não foi possível auto-completar o cenário. Tente novamente.',
      });
    } finally {
      setIsAutoCompleting(false);
    }
  };

  const handleExpandDescription = async () => {
    if (!description.trim()) {
      toast({
        variant: 'destructive',
        title: 'Descrição vazia',
        description: 'Escreva algumas palavras-chave para a IA expandir ou use "Auto-Completar com IA".',
      });
      return;
    }
    setIsExpanding(true);
    try {
      const newDescription = await expandDescriptionWithAI('', description, name);
      if (newDescription) {
        setDescription(newDescription);
        toast({ title: 'Descrição expandida', description: 'A IA enriqueceu sua descrição.' });
      } else {
        toast({ variant: 'destructive', title: 'Erro de IA', description: 'Não foi possível expandir a descrição.' });
      }
    } finally {
      setIsExpanding(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setName('');
      setDescription('');
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>Criar Novo Cenário</DialogTitle>
          <DialogDescription>
            Dê um nome e uma descrição para seu novo mundo, ou deixe campos em branco e clique em &quot;Auto-Completar com IA&quot;.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Nome
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="col-span-3"
              placeholder="Ex: Ilha das Cachoeiras Invertidas"
              disabled={isBusy}
            />
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="description" className="text-right pt-2">
              Descrição
            </Label>
            <div className="col-span-3 relative">
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Uma terra de grama verdejante com rios de água cristalina..."
                rows={5}
                className="pr-10"
                disabled={isBusy}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 h-7 w-7"
                onClick={handleExpandDescription}
                disabled={isBusy}
                title="Expandir descrição com IA"
              >
                {isExpanding ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                <span className="sr-only">Expandir com IA</span>
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="secondary"
            onClick={handleAutoComplete}
            disabled={isBusy}
          >
            {isAutoCompleting ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Auto-Completar com IA
          </Button>
          <Button type="button" onClick={handleCreate} disabled={isBusy}>
            Criar Cenário
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
