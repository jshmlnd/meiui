"use client";

import { CardMockup, type CardMockupProps } from "@/registry/mei/card-mockup/card-mockup";

export type VisaCardProps = {
  /** The name of the cardholder. */
  name: string;
  /** The bank, at the top left. */
  bank?: string;
  /** Never a real one: it ends up in the page. */
  number?: string;
  expires?: string;
  /** The three digits on the back. */
  code?: string;
  /** The word at the bottom right. */
  network?: string;
  /** What it is made of. Metal and glass keep the number on the back. */
  variant?: "metal" | "plastic" | "glass" | "holo";
  /** Any CSS color for the card. */
  color?: string;
  motion?: "float" | "flip" | "spin" | "none";
} & Partial<Pick<CardMockupProps, "turn" | "tilt" | "label" | "className">>;

/** A 3D bank card. Drag it to turn it; a click or Enter turns it over. */
export function VisaCard({ name, bank = "", number = "4000 1234 5678 9010", expires = "09/31", code = "123", network = "VISA", variant = "metal", color = "#1B1C21", motion = "float", turn = -24, tilt = 12, label, className }: VisaCardProps) {
  return (
    <CardMockup
      look={{ kind: "visa", variant, color, company: bank, name, number, expires, code, network }}
      motion={motion === "float" ? "idle" : motion}
      turn={turn}
      tilt={tilt}
      label={label ?? [bank, network, "card"].filter(Boolean).join(" ")}
      className={className}
    />
  );
}
