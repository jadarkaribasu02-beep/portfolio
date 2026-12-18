import {
  Blocks,
  Box,
  Braces,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Layers,
  Layout,
  Palette,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const SKILL_ICON_MAP: Record<string, { label: string; icon: LucideIcon }> = {
  code: { label: "Code", icon: Code2 },
  terminal: { label: "Terminal", icon: Terminal },
  braces: { label: "Braces", icon: Braces },
  filecode: { label: "Language File", icon: FileCode2 },
  layout: { label: "Frontend / UI", icon: Layout },
  palette: { label: "Design / CSS", icon: Palette },
  globe: { label: "Web", icon: Globe },
  server: { label: "Backend / API", icon: Server },
  database: { label: "Database", icon: Database },
  cpu: { label: "DSA / Systems", icon: Cpu },
  layers: { label: "Full Stack", icon: Layers },
  blocks: { label: "Architecture", icon: Blocks },
  wrench: { label: "Tools", icon: Wrench },
  git: { label: "Git / VCS", icon: GitBranch },
  cloud: { label: "Cloud / Deploy", icon: Cloud },
  box: { label: "Containers", icon: Box },
  shield: { label: "Auth / Security", icon: ShieldCheck },
  sparkles: { label: "General", icon: Sparkles },
};

export function getSkillIcon(iconKey: string | null | undefined): LucideIcon {
  if (!iconKey) return Sparkles;
  const entry = SKILL_ICON_MAP[iconKey.toLowerCase()];
  return entry ? entry.icon : Sparkles;
}

export const SKILL_ICON_OPTIONS = Object.entries(SKILL_ICON_MAP).map(([value, meta]) => ({
  value,
  label: meta.label,
}));
