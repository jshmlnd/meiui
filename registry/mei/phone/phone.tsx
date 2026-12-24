"use client";

import { Mockup, type MockupProps } from "@/registry/mei/mockup/mockup";

export type PhoneProps = Omit<MockupProps, "device" | "open">;

/** A 3D phone with your picture or video on its screen. Drag it, or use the arrow keys, to turn it. */
export function Phone(props: PhoneProps) {
  return <Mockup {...props} device="phone" />;
}
