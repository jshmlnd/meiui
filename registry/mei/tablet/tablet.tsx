"use client";

import { Mockup, type MockupProps } from "@/registry/mei/mockup/mockup";

export type TabletProps = Omit<MockupProps, "device" | "open">;

/** A 3D tablet with your picture or video on its screen. Drag it, or use the arrow keys, to turn it. */
export function Tablet(props: TabletProps) {
  return <Mockup {...props} device="tablet" />;
}
