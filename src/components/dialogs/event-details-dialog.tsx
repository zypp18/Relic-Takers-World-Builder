'use client';

import { useCallback, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { EVENT_TYPE_DETAILS } from '@/lib/constants';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';

function cleanMarkdown(text: string | undefined): string {
  if (!text) return '';

  let formatted = text;
  formatted = formatted.replace(/([^\n])\s*(#{2,6}\s+)/g, '$1\n\n$2');
  formatted = formatted.replace(/(?<!\*)\*(?!\*)\s*/g, '\n* ');
  formatted = formatted.replace(/\n{3,}/g, '\n\n');

  return formatted.trim();
}

const MARKDOWN_COMPONENTS: Components = {
  h2: ({ ...props }) => <h2 className="text-2xl font-bold mt-6 mb-3" {...props} />,
  h3: ({ ...props }) => <h3 className="text-xl font-bold mt-4 mb-2" {...props} />,
  p: ({ ...props }) => <p className="mb-4" {...props} />,
  ul: ({ ...props }) => <ul className="list-disc pl-5 mb-4" {...props} />,
  li: ({ ...props }) => <li className="mb-1" {...props} />,
};

interface EventDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coords: { x: number; y: number };
}

export default function EventDetailsDialog({ open, onOpenChange, coords }: EventDetailsDialogProps) {
  const deleteEvent = useWorldBuilderStore((state) => state.deleteEvent);
  const { toast } = useToast();

  const key = `${coords.x},${coords.y}`;
  const event = useWorldBuilderStore(
    useCallback(
      (state) => {
        const scenario = state.scenarios.find((s) => s.id === state.activeScenarioId);
        return scenario?.grid[key]?.event;
      },
      [key]
    )
  );

  const generated = event?.generatedDetails;
  const markdownContent = useMemo(() => {
    if (!generated) return '';
    return `## Descrição do Ambiente\n${cleanMarkdown(generated.description)}\n\n## Detalhes do Evento\n${cleanMarkdown(generated.details)}`;
  }, [generated]);

  const handleDelete = () => {
    deleteEvent(coords);
    onOpenChange(false);
    toast({ title: 'Evento removido', description: 'A célula está vazia novamente.' });
  };

  if (!event) return null;

  const details = EVENT_TYPE_DETAILS[event.type];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl flex flex-col h-[90vh]">
        <DialogHeader>
          {generated ? (
            <>
              <DialogTitle className="flex items-center gap-2 text-3xl font-headline">
                <details.icon className="h-8 w-8 shrink-0" />
                {generated.title || event.name}
              </DialogTitle>
              <DialogDescription>
                {`Rank ${event.rank} | ${details.label}`}
              </DialogDescription>
            </>
          ) : (
            <DialogTitle>Gerando evento...</DialogTitle>
          )}
        </DialogHeader>
        <div className="flex-1 overflow-hidden -mx-6">
          <ScrollArea className="h-full px-6">
            {!generated ? (
              <div className="flex flex-col items-center justify-center h-full py-16">
                <LoaderCircle className="h-16 w-16 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">A IA está forjando os detalhes deste evento...</p>
              </div>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                  {markdownContent}
                </ReactMarkdown>
              </div>
            )}
          </ScrollArea>
        </div>
        <DialogFooter>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir Evento
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. Isso excluirá permanentemente o evento desta célula.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
