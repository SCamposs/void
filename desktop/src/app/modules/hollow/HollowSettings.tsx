import { useState } from "react";
import { bond } from "./bond";
import { habits } from "./habits";
import { useConfirm } from "../../components/ui/use-confirm";
import { Button, Select, Disclosure, DisclosureTitle, DisclosureBody } from "../../components/ui/Controls";
import { useHollow } from "./preferences";

export function HollowSettings() {
  const {scope,tone,invitations,learning,change} = useHollow();
  const confirm=useConfirm();
  const [summary,setSummary]=useState(habits.summary);
  const title=(id:string)=>id.charAt(0).toUpperCase()+id.slice(1);
  const labels:Record<string,string>={dock:"Starting ledge",left:"Left wall",right:"Right wall",upperLeft:"Ceiling, left",upperRight:"Ceiling, right",lowerLeft:"Lower left"};
  async function forget(){
    if(!await confirm("Forget Hollow's favorite modules and sitting spots? Your game history and other settings will stay intact.")) return;
    habits.clear();
    setSummary(habits.summary());
  }
  return <><section data-hollow-panel="" className="border border-[var(--border)] p-4">
    <h2 className="font-medium">Hollow</h2>
    <p className="mt-2 text-xs text-[var(--muted)]">Hold Hollow or focus him and hold P to pet. Move gently across his head or stay still for a nap. Reduced motion keeps him seated.</p>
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
      <div className="grid gap-2">
        <span>Place memory</span>
        <Select label="Hollow place memory" value={learning ? "on" : "paused"} onValueChange={value=>change({learning:value==="on"})}>
          <option value="on">On</option>
          <option value="paused">Paused</option>
        </Select>
      </div>
    </div>
    <p className="mt-2 text-xs text-[var(--muted)]">Invitations let Hollow reach out when idle. Reduced motion turns invitations off.</p>
    <div className="mt-3 border-t border-[var(--border)] pt-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p>Favorite module <strong className="ml-1">{summary.favorite ? title(summary.favorite) : "No favorite yet"}</strong></p>
        <Button disabled={!summary.hasData} onClick={forget} className="text-xs text-[var(--muted)] hover:underline disabled:opacity-50">Forget places</Button>
      </div>
      {summary.corners.length>0 && <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
        {summary.corners.map(({id,spot})=><div key={id} className="contents"><dt className="text-[var(--muted)]">{title(id)}</dt><dd>{labels[spot] ?? title(spot)+" divider"}</dd></div>)}
      </dl>}
      <p className="mt-2 text-[var(--muted)]">{learning
        ? "Hollow remembers where you spend time and where he sits. Stored locally and included in backups."
        : "Hollow keeps his memories but stops learning and using them."}</p>
    </div>
  </section>
    <BondSettings />
  </>;
}

function BondSettings(){
  const {bonding,change}=useHollow();
  const confirm=useConfirm();
  const [cleared,setCleared]=useState(false);
  async function forget(){
    if(!await confirm("Forget Hollow's greetings and familiarity? Favorite places and other settings will stay intact.")) return;
    bond.forget();
    setCleared(true);
  }
  return <Disclosure className="border border-[var(--border)] p-4">
    <DisclosureTitle className="cursor-pointer font-medium">Hollow greetings</DisclosureTitle>
    <DisclosureBody>
      <p className="mt-3 max-w-[74ch] text-xs leading-5 text-[var(--muted)]">
        Hollow learns from greetings and can welcome you back after 10 minutes away.
        Familiarity and the latest visit and greeting times are stored locally, rounded to the minute, and included in backups.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <span>Greeting memory</span>
        <div>
          <Select label="Hollow greeting memory" value={bonding ? "on" : "paused"} onValueChange={value=>change({bonding:value==="on"})}>
            <option value="on">On</option>
            <option value="paused">Paused</option>
          </Select>
        </div>
        <Button className="text-xs text-[var(--muted)] hover:underline" onClick={forget}>Forget greetings</Button>
      </div>
      <p role="status" className="mt-2 text-xs text-[var(--muted)]">
        {cleared ? "Greeting memory cleared." : bonding ? "Turn off Invitations to keep learning without welcome gestures." : "Learning and welcome gestures are paused. Familiarity is preserved."}
      </p>
    </DisclosureBody>
  </Disclosure>;
}
