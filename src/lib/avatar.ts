export interface AvatarPreset {
  id: string;
  label: string;
  gradient: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "preset:rose-amber",
    label: "Sinema Kızılı",
    gradient: "from-rose-600 to-amber-500",
  },
  {
    id: "preset:cyan-indigo",
    label: "Bilim Kurgu",
    gradient: "from-cyan-500 to-indigo-600",
  },
  {
    id: "preset:emerald-teal",
    label: "Festival Yeşili",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    id: "preset:purple-pink",
    label: "Gece Moru",
    gradient: "from-purple-600 to-pink-500",
  },
  {
    id: "preset:gold-orange",
    label: "Altın Palmiye",
    gradient: "from-amber-400 to-orange-600",
  },
  {
    id: "preset:zinc-slate",
    label: "Kara Film (Noir)",
    gradient: "from-zinc-600 to-slate-800",
  },
];

export function getAvatarGradient(avatarUrl?: string | null): string {
  const found = AVATAR_PRESETS.find((p) => p.id === avatarUrl);
  return found?.gradient ?? AVATAR_PRESETS[0].gradient;
}
