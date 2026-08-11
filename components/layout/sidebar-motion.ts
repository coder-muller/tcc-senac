/** Shared collapse motion for sidebar chrome — opacity / max-width only. */
export const sidebarFade =
  "transition-opacity duration-sidebar ease-out-strong motion-reduce:transition-none"

export const sidebarCollapseLabel =
  "min-w-0 flex-none overflow-hidden transition-[max-width,opacity] duration-sidebar ease-out-strong max-w-40 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0 motion-reduce:transition-none"

export const sidebarCollapseIcon =
  "shrink-0 overflow-hidden transition-[opacity,width,margin] duration-sidebar ease-out-strong group-data-[collapsible=icon]:ml-0 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0 motion-reduce:transition-none"
