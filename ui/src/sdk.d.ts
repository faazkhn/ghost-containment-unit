// Types for the host-provided SDK, written from kiro.dev/docs/crew/apps/sdk (the package is not on npm).
declare module "@kirocrew/app-sdk" {
  export function useAppApi(): { get(path: string): Promise<unknown>; post(path: string, body?: unknown): Promise<unknown> };
  export function useAppEvents(event: string, cb: (payload: unknown) => void): () => void;
  export function useNotify(): (text: string, opts?: Record<string, unknown>) => void;
  export function useNavBadge(): (count: number) => void;
}
declare module "@kirocrew/app-sdk/ui" {
  import type { FC, ReactNode } from "react";
  type P = { children?: ReactNode; [k: string]: unknown };
  export const Card: FC<P>, CardTitle: FC<P>, PageHeader: FC<P>, StatCard: FC<P>, EmptyState: FC<P>, Badge: FC<P>;
}
