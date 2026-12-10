// Shipment progress for the order page. Nothing really ships in this example,
// so an order moves one step along per demo step: a minute by default, or
// PET_STORE_DEMO_STEP_SECONDS. That makes tracking (and anything that waits for
// delivery) something you can watch happen instead of waiting days.

export const SHIPMENT_STEPS = [
  { id: "placed", label: "Order placed" },
  { id: "shipped", label: "Shipped" },
  { id: "out-for-delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STEPS)[number]["id"];

export type TrackedStep = {
  id: ShipmentStatus;
  label: string;
  // When the step was reached, or null if it hasn't been yet.
  at: string | null;
};

export function demoStepMs(): number {
  const seconds = Number(process.env.PET_STORE_DEMO_STEP_SECONDS);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : 60) * 1000;
}

export function trackShipment(
  createdAt: string,
  now = Date.now(),
): {
  status: ShipmentStatus;
  steps: TrackedStep[];
  deliveredAt: string | null;
} {
  const start = Date.parse(createdAt);
  const step = demoStepMs();
  const steps = SHIPMENT_STEPS.map(({ id, label }, i) => {
    const at = start + i * step;
    return { id, label, at: at <= now ? new Date(at).toISOString() : null };
  });
  const reached = steps.filter((s) => s.at !== null);
  return {
    status: reached[reached.length - 1].id,
    steps,
    deliveredAt: steps[steps.length - 1].at,
  };
}

// Twelve characters, like a real carrier's: "PS" and ten digits.
export function newTrackingNumber(): string {
  const digits = crypto.getRandomValues(new Uint8Array(10));
  return `PS${Array.from(digits, (d) => d % 10).join("")}`;
}

// "every minute", "every 5 seconds": for the note that explains the demo clock.
export function describeDemoStep(): string {
  const seconds = demoStepMs() / 1000;
  if (seconds === 60) return "every minute";
  if (seconds % 60 === 0) return `every ${seconds / 60} minutes`;
  return seconds === 1 ? "every second" : `every ${seconds} seconds`;
}
