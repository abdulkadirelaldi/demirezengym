import type { ReactElement } from "react";
import type { ServiceIcon as Kind } from "@/server/queries/types";
import { ActivityIcon, AppleIcon, DumbbellIcon, FlameIcon, HeartIcon, PilatesIcon, TrophyIcon, type IconProps } from "@/components/ui/icons";

const MAP: Record<Kind, (p: IconProps) => ReactElement> = {
  dumbbell: DumbbellIcon,
  trophy: TrophyIcon,
  pilates: PilatesIcon,
  heart: HeartIcon,
  apple: AppleIcon,
  flame: FlameIcon,
  activity: ActivityIcon,
};

export function ServiceIcon({ icon, ...props }: { icon: Kind | null } & IconProps) {
  const Icon = MAP[icon ?? "dumbbell"] ?? DumbbellIcon;
  return <Icon {...props} />;
}
