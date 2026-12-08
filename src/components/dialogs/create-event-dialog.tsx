'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { EVENT_TYPES, EVENT_RANKS, EXTREME_EVENT_RANKS, EventType, EventRank } from '@/lib/types';
import { EVENT_TYPE_DETAILS } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, X } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';

interface CreateEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coords: { x: number; y: number };
}

export default function CreateEventDialog({ open, onOpenChange, coords }: CreateEventDialogProps) {
  const createEvent = useWorldBuilderStore((state) => state.createEvent);
  const generateEventsForCells = useWorldBuilderStore((state) => state.generateEventsForCells);
  const updateCell = useWorldBuilderStore((state) => state.updateCell);
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [eventName, setEventName] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventRank, setEventRank] = useState<EventRank>('F');

  const handleEventTypeSelect = (type: EventType) => {
    setEventType(type);
    setEventRank(type === 'Extreme Area' ? 'A' : 'F');
    setStep(2);
  };

  const handleCreateEvent = async () => {
    if (!eventType) return;
    onOpenChange(false);
    toast({
      title: 'Evento em criação',
      description: 'A IA está gerando os detalhes do seu novo evento.',
    });
    const ok = await createEvent(coords, eventType, eventRank, eventName, eventDescription);
    if (!ok) {
      toast({
        variant: 'destructive',
        title: 'Erro ao criar evento',
        description: 'Não foi possível gerar o evento com a IA. Tente novamente.',
      });
    }
  };

  const handleAutoGenerateSingle = async () => {
    onOpenChange(false);
    toast({
      title: 'Gerando evento com IA',
      description: 'A IA está criando tipo, rank, nome e detalhes com base no cenário.',
    });
    const result = await generateEventsForCells([coords]);
    if (result.failed > 0) {
      toast({
        variant: 'destructive',
        title: 'Erro ao gerar evento',
        description: 'Não foi possível gerar o evento com a IA. Tente novamente.',
      });
    }
  };

  const handleBlockCell = () => {
    updateCell(coords, { type: 'blocked' });
    onOpenChange(false);
  };

  const reset = () => {
    setStep(1);
    setEventType(null);
    setEventName('');
    setEventDescription('');
    setEventRank('F');
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setTimeout(reset, 200);
    }
    onOpenChange(isOpen);
  };

  const ranks = eventType === 'Extreme Area' ? EXTREME_EVENT_RANKS : EVENT_RANKS;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        {step === 1 && (
          <>
            <DialogHeader>
              <DialogTitle>Criar Novo Evento</DialogTitle>
              <DialogDescription>
                Escolha o tipo de evento para a célula ({coords.x}, {coords.y}), deixe a IA criar tudo ou bloqueie a área.
                Dica: segure Ctrl e clique em várias células no mapa para gerar vários eventos de uma vez.
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="grid grid-cols-2 gap-4 py-4 pr-4">
                {EVENT_TYPES.map((type) => {
                  const details = EVENT_TYPE_DETAILS[type];
                  return (
                    <Button
                      key={type}
                      variant="outline"
                      className="h-24 flex-col p-4 text-center"
                      onClick={() => handleEventTypeSelect(type)}
                    >
                      <details.icon className="h-8 w-8 mb-2 shrink-0" />
                      <span className="text-sm">{details.label}</span>
                    </Button>
                  );
                })}
              </div>
            </ScrollArea>
            <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
              <Button variant="secondary" onClick={handleAutoGenerateSingle}>
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar Tudo com IA
              </Button>
              <Button variant="destructive" onClick={handleBlockCell}>
                <X className="mr-2 h-4 w-4" /> Bloquear Área
              </Button>
            </DialogFooter>
          </>
        )}
        {step === 2 && eventType && (
          <>
            <DialogHeader>
              <DialogTitle>{EVENT_TYPE_DETAILS[eventType].label}</DialogTitle>
              <DialogDescription>Adicione detalhes para a IA gerar o conteúdo do evento.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="event-name">Nome do Evento (opcional)</Label>
                <Input
                  id="event-name"
                  placeholder="A IA criará um se deixado em branco"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-desc">Descrição Breve / Palavras-chave</Label>
                <Textarea
                  id="event-desc"
                  placeholder="Ex: Floresta densa, ruínas antigas, cogumelos brilhantes"
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-rank">Rank</Label>
                <Select value={eventRank} onValueChange={(value) => setEventRank(value as EventRank)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o Rank" />
                  </SelectTrigger>
                  <SelectContent>
                    {ranks.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setStep(1)}>
                Voltar
              </Button>
              <Button onClick={handleCreateEvent}>Criar Evento</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
