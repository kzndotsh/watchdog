import { useModKeyLabel } from "@/shared/hooks/use-mod-key-label";
import { formatChord, HOTKEYS, hotkeyDef } from "@/shared/lib/hotkeys";
import { ActionShortcutChord } from "@/shared/ui/actions/action-shortcut-chord";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/primitives/dialog";

type ShortcutsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const modKeyLabel = useModKeyLabel();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Shortcuts</DialogTitle>
          <DialogDescription>
            {formatChord(hotkeyDef("command-palette").chord, modKeyLabel)} then
            type to search the Active Case or jump to a page.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3">
          {HOTKEYS.map((entry) => (
            <li
              key={entry.id}
              className="flex items-start justify-between gap-4 text-sm"
            >
              <div className="min-w-0">
                <div>{entry.label}</div>
                <div className="text-muted-foreground">{entry.description}</div>
              </div>
              <ActionShortcutChord chord={entry.chord} />
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
