import { SOLAR } from "./solar-icons";

export type SolarIconProps = Readonly<{
  /** Name from `solar-icons.ts`, e.g. "moon-bold-duotone". */
  name: string;
  size?: number;
  className?: string;
}>;

/** Inline Solar icon (same icon set as the shop admin / Larkon). Decorative: hidden from assistive tech. */
export function SolarIcon({ name, size = 24, className }: SolarIconProps) {
  const body = SOLAR[name];
  if (!body) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden
      focusable="false"
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
