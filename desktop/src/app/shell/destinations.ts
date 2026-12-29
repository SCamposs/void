import { AudioLines, BookOpen, Home as HomeIcon, Keyboard, Layers3, Settings } from "lucide-react";
import { VoidMark } from "../components/ui/VoidMark";

export const destinations = [
  { id: "home", label: "Home", icon: HomeIcon, detail: "Your space to begin." },
  { id: "mind", label: "Mind", icon: VoidMark, detail: "Think and write with a local model." },
  { id: "library", label: "Library", icon: BookOpen, detail: "Find and use your local documents." },
  { id: "typing", label: "Typing", icon: Keyboard, detail: "Find your rhythm, one word at a time." },
  { id: "orbit", label: "Orbit", icon: AudioLines, detail: "A visual instrument that responds to sound." },
  { id: "stacker", label: "Stacker", icon: Layers3, detail: "Make room for the next piece." },
  { id: "settings", label: "Settings", icon: Settings, detail: "Updates and your local data." },
] as const;
