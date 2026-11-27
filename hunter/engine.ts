// The crew does not reimplement GHOST TRAP: it imports the engine from a sibling checkout.
// Clone both repos side by side (…/ghost-trap and …/ghost-containment-unit), or set GHOST_TRAP_DIR.
export * from "../../ghost-trap/packages/engine/src/index.ts";
export { ghostcart } from "../../ghost-trap/hauntbench/apps/ghostcart/src/index.ts";
export { ghostdocs } from "../../ghost-trap/hauntbench/apps/ghostdocs/src/index.ts";
export { loadSpecimens } from "../../ghost-trap/hauntbench/src/specimens.ts";
