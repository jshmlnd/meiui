"use client";

import { Mockup, type MockupProps } from "@/registry/mei/mockup/mockup";

export type LaptopProps = Omit<MockupProps, "device">;

/** A 3D laptop with your picture or video on its screen. Drag it, or use the arrow keys, to turn it. */
export function Laptop(props: LaptopProps) {
  return <Mockup {...props} device="laptop" />;
}
