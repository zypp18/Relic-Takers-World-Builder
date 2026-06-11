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
import { Pencil, LoaderCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface NewScenarioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function NewScenarioDialog({ open, onOpenChange }: NewScenarioDialogProps) {
  const { addScenario, expandDescriptionWithAI, isLoadingAI } = useWorldBuilderStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { toast } = useToast();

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
        description: 'Por favor, preencha o nome e a descrição do cenário.',
      });
    }
  };
  
  const handleExpandDescription = async () => {
    if (!description.trim()) {
        toast({
            variant: 'destructive',
            title: 'Descrição vazia',
            description: 'Escreva algumas palavras-chave para a IA expandir.',
        });
        return;
    }
    const newDescription = await expandDescriptionWithAI('', description);
    if (newDescription) {
        setDescription(newDescription);
        toast({ title: 'Descrição expandida', description: 'A IA enriqueceu sua descrição.'});
    } else {
        toast({ variant: 'destructive', title: 'Erro de IA', description: 'Não foi possível expandir a descrição.' });
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
        setName('');
        setDescription('');
    }
    onOpenChange(isOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Criar Novo Cenário</DialogTitle>
          <DialogDescription>
            Dê um nome e uma descrição para seu novo mundo. A IA pode ajudar a enriquecer sua visão.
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
              />
              <Button 
                size="icon" 
                variant="ghost" 
                className="absolute top-2 right-2 h-7 w-7"
                onClick={handleExpandDescription}
                disabled={isLoadingAI}
                title="Expandir com IA"
              >
                {isLoadingAI ? <LoaderCircle className="animate-spin" /> : <Pencil />}
                <span className="sr-only">Expandir com IA</span>
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleCreate}>Criar Cenário</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
