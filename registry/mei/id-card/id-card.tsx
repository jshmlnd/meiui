"use client";

import { CardMockup, type CardMockupProps } from "@/registry/mei/card-mockup/card-mockup";

export type IdCardProps = {
  name: string;
  role?: string;
  company?: string;
  number?: string;
  /** Address of the photo. A head and shoulders in the card's color without it. */
  photo?: string;
  /** How it looks: a white staff card, a large event pass, a dark card, or a staff card in a hard case. */
  variant?: "staff" | "event" | "dark" | "holder";
  /** What it hangs from. With none it floats by itself. */
  hanger?: "lanyard" | "clip" | "none";
  /** Any CSS color for the lanyard and the printing. */
  color?: string;
  motion?: "swing" | "flip" | "spin" | "none";
} & Partial<Pick<CardMockupProps, "turn" | "tilt" | "label" | "className">>;

/** A 3D badge on a lanyard. Pull it and let go to make it swing; a click or Enter turns it over. */
export function IdCard({ name, role = "", company = "", number = "", photo, variant = "staff", hanger = "lanyard", color = "#E4572E", motion = "swing", turn = -14, tilt = 0, label, className }: IdCardProps) {
  return (
    <CardMockup
      look={{ kind: "id", variant, hanger, color, company, name, role, number }}
      photo={photo}
      motion={motion === "swing" ? "idle" : motion}
      turn={turn}
      tilt={tilt}
      label={label ?? `ID card: ${[name, role, company].filter(Boolean).join(", ")}`}
      className={className}
    />
  );
}
