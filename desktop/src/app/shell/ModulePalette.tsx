import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Input } from "../components/ui/Controls";
import type { ModuleId } from "../store/appStore";
import { destinations } from "./destinations";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  jump(module: ModuleId): void;
};

export function ModulePalette({ open, onOpenChange, jump }: Props) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const term = query.trim().toLowerCase();
  const matches = destinations.filter(({ label, detail }) =>
    `${label} ${detail}`.toLowerCase().includes(term)
  );

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="void-dialog-backdrop" />
        <Dialog.Popup className="void-command-palette" initialFocus={search} onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
          const inSearch = event.target === search.current;
          if (inSearch && event.key === "Enter" && matches.length) {
            event.preventDefault();
            if (!event.repeat) jump(matches[0].id);
            return;
          }
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          const buttons = Array.from(results.current?.querySelectorAll("button") ?? []);
          const index = buttons.findIndex((button) => button === event.target);
          if (!inSearch && index < 0) return;
          event.preventDefault();
          const next = event.key === "ArrowDown" ? index + 1 : inSearch ? buttons.length - 1 : index - 1;
          (buttons[next] ?? search.current)?.focus();
        }}>
          <div className="palette-heading">
            <Dialog.Title>Go somewhere</Dialog.Title>
            <Dialog.Close render={<Button aria-label="Close navigation"><X size={17} /></Button>} />
          </div>
          <Dialog.Description className="sr-only">Use the arrow keys to browse or Enter to open the first match.</Dialog.Description>
          <Input ref={search} aria-label="Search modules" placeholder="Find a module…" value={query}
            onChange={(event) => setQuery(event.target.value)} />
          <div className="palette-results" ref={results}>
            {matches.map(({ id, label, icon: Icon, detail }) => (
              <Button key={id} onClick={() => jump(id)}>
                <Icon size={18} aria-hidden="true" />
                <span><strong>{label}</strong><small>{detail}</small></span>
                <ArrowRight size={15} aria-hidden="true" />
              </Button>
            ))}
            {!matches.length && <p role="status">No modules found.</p>}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
