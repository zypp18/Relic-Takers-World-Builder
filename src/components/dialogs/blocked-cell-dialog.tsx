'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useWorldBuilderStore } from '@/hooks/use-world-builder-store';
import { Unlock } from 'lucide-react';

interface BlockedCellDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coords: { x: number; y: number };
}

export default function BlockedCellDialog({ open, onOpenChange, coords }: BlockedCellDialogProps) {
    const { updateCell } = useWorldBuilderStore();

    const handleUnblock = () => {
        updateCell(coords, { type: 'empty' });
        onOpenChange(false);
    }
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Área Bloqueada</DialogTitle>
          <DialogDescription>
            Esta célula ({coords.x}, {coords.y}) foi marcada como bloqueada.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
            <Button onClick={handleUnblock}>
                <Unlock className="mr-2 h-4 w-4"/>
                Desbloquear Área
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
