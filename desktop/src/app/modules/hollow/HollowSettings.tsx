import { Select } from "../../components/ui/Controls";
import { useHollow } from "./preferences";

export function HollowSettings() {
  const {scope,tone,invitations,change} = useHollow();
  return <section data-hollow-panel="" className="border border-[var(--border)] p-4">
    <h2 className="font-medium">Hollow</h2>
    <p className="mt-2 text-xs text-[var(--muted)]">Choose where Hollow explores when idle. Reduced motion keeps him seated.</p>
    <div className="mt-4 flex flex-wrap gap-4 text-sm">
      <div className="grid gap-2">
        <span>Presence</span>
        <Select label="Hollow presence" value={scope} onValueChange={value => {
          if (value==="all" || value==="mind" || value==="fixed" || value==="off") change({scope:value});
        }}>
          <option value="all">Explore VOID</option>
          <option value="mind">Mind only</option>
          <option value="fixed">Stay seated</option>
          <option value="off">Hidden</option>
        </Select>
      </div>
      <div className="grid gap-2">
        <span>Palette</span>
        <Select label="Hollow palette" value={tone} onValueChange={value => {
          if (value==="mood" || value==="violet") change({tone:value});
        }}>
          <option value="mood">Glacial · Mood</option>
          <option value="violet">Original violet</option>
        </Select>
      </div>
      <div className="grid gap-2">
        <span>Invitations</span>
        <Select label="Hollow invitations" value={invitations ? "on" : "off"} onValueChange={value=>change({invitations:value==="on"})}>
          <option value="on">When idle</option>
          <option value="off">Off</option>
        </Select>
      </div>
    </div>
    <p className="mt-2 text-xs text-[var(--muted)]">Hollow can make a quiet gesture during a pause. Reduced motion turns invitations off.</p>
  </section>;
}
