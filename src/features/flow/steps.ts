import { Camera, PenLine, Scan, Send, SunMoon, type LucideIcon } from 'lucide-react';

/**
 * The core flow, in order: photo → place → design → preview → share.
 * One list for the introduction and the workspace, so they cannot disagree.
 * Titles live in the translations under `steps.items.<key>`.
 */
export const FLOW_STEPS = [
  { key: 'photo', icon: Camera },
  { key: 'place', icon: Scan },
  { key: 'design', icon: PenLine },
  { key: 'preview', icon: SunMoon },
  { key: 'share', icon: Send },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

export type FlowStepKey = (typeof FLOW_STEPS)[number]['key'];

/** Steps that work in this release. The rest are shown as coming soon. */
export const AVAILABLE_STEPS: ReadonlySet<FlowStepKey> = new Set<FlowStepKey>(['photo', 'place']);
