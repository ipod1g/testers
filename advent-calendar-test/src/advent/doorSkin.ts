export type DoorStatus = "past" | "today" | "locked";

const SKINS: Record<DoorStatus | "opened", string> = {
  past: "bg-linear-to-b from-lift to-raised shadow-[inset_0_1px_0_var(--color-line)]",
  today: "bg-paper text-well",
  locked: "bg-linear-to-b from-raised to-card shadow-[inset_0_1px_0_var(--color-line)]",
  opened: "bg-well shadow-[inset_0_0_0_1px_var(--color-line)]",
};

/** Surface classes for a door. The flying shards wear these too, so they match on landing. */
export const doorSkin = (status: DoorStatus | "opened") => SKINS[status];
