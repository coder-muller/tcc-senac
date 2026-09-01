/** Shared class names for the collapsible cards on the customer payments tab. */
export const collapsibleTriggerClassName =
  "mx-2 cursor-pointer items-center gap-0 rounded-lg px-4 py-2 transition-colors duration-150 ease-out-strong outline-none select-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted/60"

export const collapsiblePanelClassName =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden"
