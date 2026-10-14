"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import {
  adminNav,
  adminNavItem,
  platformNav,
  settingsNav,
  settingsNavItem,
  type NavItem,
} from "@/components/layout/nav-items"
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/components/ui/empty"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  useDebouncedTerm,
  useSearchEverything,
  useSearchGroup,
} from "@/hooks/use-global-search"
import { useHotkey } from "@/hooks/use-hotkey"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"
import {
  MIN_SEARCH_LENGTH,
  SEARCH_GROUP_LABEL,
  type SearchGroupKey,
  type SearchHit,
} from "@/server/search/search-schema"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  SearchIcon,
  Cancel01Icon,
  Calendar03Icon,
  File02Icon,
  HistoryIcon,
  Tag01Icon,
  UserCircleIcon,
  UserGroupIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"

type CommandPaletteContextValue = { open: () => void }

const CommandPaletteContext =
  React.createContext<CommandPaletteContextValue | null>(null)

export function useCommandPalette() {
  const context = React.useContext(CommandPaletteContext)

  if (!context) {
    throw new Error(
      "useCommandPalette precisa de um CommandPaletteProvider acima."
    )
  }

  return context
}

const GROUP_ICON: Record<SearchGroupKey, IconSvgElement> = {
  customers: UserGroupIcon,
  events: Calendar03Icon,
  transactions: Wallet01Icon,
  history: HistoryIcon,
  documents: File02Icon,
  categories: Tag01Icon,
  members: UserCircleIcon,
}

/**
 * On a wide screen the panel unfolds from the search field in the top-left
 * corner instead of arriving in the middle of the page, so you can see where
 * it came from. On a phone there is no corner worth growing from — it takes
 * the screen, which is also where the keyboard expects it.
 */
const PANEL = [
  "top-0 left-0 h-dvh w-full max-w-none translate-x-0 translate-y-0",
  "max-md:rounded-none!",
  "md:top-16 md:left-2 md:h-auto md:w-[36rem] md:max-w-[calc(100vw-1rem)]",
  "origin-top-left duration-150 ease-out-strong data-closed:duration-100",
  "data-open:zoom-in-95 data-open:slide-in-from-top-2 data-open:slide-in-from-left-2",
  "data-closed:zoom-out-95 data-closed:slide-out-to-top-2 data-closed:slide-out-to-left-2",
  // The phone panel fills the screen; scaling it from a corner would read as
  // the whole app zooming. Fade only, there and under reduced motion.
  "max-md:data-open:zoom-in-100 max-md:data-open:slide-in-from-top-0 max-md:data-open:slide-in-from-left-0",
  "max-md:data-closed:zoom-out-100 max-md:data-closed:slide-out-to-top-0 max-md:data-closed:slide-out-to-left-0",
  "motion-reduce:data-open:zoom-in-100 motion-reduce:data-open:slide-in-from-top-0 motion-reduce:data-open:slide-in-from-left-0",
  "motion-reduce:data-closed:zoom-out-100 motion-reduce:data-closed:slide-out-to-top-0 motion-reduce:data-closed:slide-out-to-left-0",
].join(" ")

/** The input carries its own field chrome, which reads as a form control in
 *  the middle of a menu. Here the row is the field. */
const FLAT_INPUT = [
  "[&_[data-slot=command-input-wrapper]]:min-w-0",
  "[&_[data-slot=command-input-wrapper]]:flex-1",
  "[&_[data-slot=command-input-wrapper]]:p-0",
  "[&_[data-slot=input-group]]:h-12!",
  "[&_[data-slot=input-group]]:rounded-none!",
  "[&_[data-slot=input-group]]:border-0",
  "[&_[data-slot=input-group]]:bg-transparent",
  "[&_[data-slot=input-group]]:shadow-none!",
  "[&_[data-slot=input-group]]:px-0!",
  "[&_[data-slot=command-input]]:text-[0.9375rem]",
  "[&_[data-slot=input-group-addon]]:hidden",
].join(" ")

type NavEntry = {
  title: string
  href: string
  section?: string
  icon: NavItem["icon"]
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
}

export function CommandPaletteProvider({
  isPlatformAdmin,
  children,
}: {
  isPlatformAdmin: boolean
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isOpen, setIsOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [scope, setScope] = React.useState<SearchGroupKey | null>(null)

  const term = useDebouncedTerm(query)
  const isSearching = query.trim().length > 0
  const { data: features } = useOrganizationFeatureSettings()

  const value = React.useMemo(() => ({ open: () => setIsOpen(true) }), [])

  useHotkey({ key: "f", handler: () => setIsOpen(true) })
  // The chord is expected to work from inside a field, the way it does in
  // every other app that has one; the bare `F` stays typing-guarded.
  useHotkey({
    key: "k",
    mod: true,
    ignoreWhenTyping: false,
    handler: () => setIsOpen(true),
  })

  function handleOpenChange(next: boolean) {
    setIsOpen(next)

    if (!next) {
      // Reopening should start clean rather than resume someone else's search.
      setQuery("")
      setScope(null)
    }
  }

  function go(href: string) {
    handleOpenChange(false)
    router.push(href)
  }

  /** The dialog closes on Escape from a capture-phase listener of its own, so
   *  taking the key back means getting in front of it: inside a group, Escape
   *  is a step back, not a way out. */
  React.useEffect(() => {
    if (!scope) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return
      }

      event.preventDefault()
      event.stopImmediatePropagation()
      setScope(null)
    }

    window.addEventListener("keydown", onKeyDown, true)

    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [scope])

  const navEntries: NavEntry[] = [
    ...platformNav.map((item) => ({ ...item })),
    // Same gate as the sidebar: a section it hides must not surface here.
    ...settingsNav
      .filter(
        (item) =>
          item.feature !== "anamnesis" || (features?.anamnesisEnabled ?? false)
      )
      .map((item) => ({
        title: item.title,
        href: item.href,
        section: settingsNavItem.title,
        icon: settingsNavItem.icon,
      })),
    ...(isPlatformAdmin
      ? adminNav.map((item) => ({
          title: item.title,
          href: item.href,
          section: adminNavItem.title,
          icon: adminNavItem.icon,
        }))
      : []),
  ]

  const needle = normalize(query.trim())
  const matchedNav = needle
    ? navEntries.filter((entry) =>
        normalize(`${entry.section ?? ""} ${entry.title}`).includes(needle)
      )
    : navEntries

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}

      <CommandDialog
        open={isOpen}
        onOpenChange={handleOpenChange}
        title="Buscar"
        description="Encontre clientes, eventos, transações e páginas do app."
        className={cn("gap-0 p-0 shadow-lg", PANEL)}
      >
        {/* The server already decided what matches; cmdk filtering on top of it
            would hide rows it never saw the text of. */}
        <Command
          shouldFilter={false}
          className="flex h-full flex-col rounded-none! md:h-auto"
        >
          <div
            className={cn("flex items-center gap-2 border-b px-3", FLAT_INPUT)}
          >
            <HugeiconsIcon
              icon={SearchIcon}
              strokeWidth={2}
              className="size-4 shrink-0 text-muted-foreground"
            />

            {scope ? (
              <ScopeChip group={scope} onClear={() => setScope(null)} />
            ) : null}

            <CommandInput
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder={
                scope
                  ? `Buscar em ${SEARCH_GROUP_LABEL[scope].toLowerCase()}...`
                  : "Buscar no Moment..."
              }
              onKeyDown={(event) => {
                // Backspace on an empty query walks out of the group, the way
                // it drops the last token in any filter field.
                if (event.key === "Backspace" && scope && query === "") {
                  event.preventDefault()
                  setScope(null)
                }
              }}
            />

            <Kbd className="hidden shrink-0 md:inline-flex">Esc</Kbd>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              aria-label="Fechar busca"
              className="-mr-1 flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 md:hidden"
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                strokeWidth={2}
                className="size-4"
              />
            </button>
          </div>

          <CommandList className="max-h-none flex-1 p-1 md:max-h-[26rem] md:flex-none">
            {scope ? (
              <ScopeResults
                group={scope}
                term={term}
                query={query}
                onSelect={go}
              />
            ) : (
              <>
                {matchedNav.length > 0 ? (
                  <CommandGroup heading={<GroupHeading label="Navegação" />}>
                    {matchedNav.map((entry) => (
                      <PaletteRow
                        key={entry.href}
                        value={entry.href}
                        icon={entry.icon}
                        title={entry.title}
                        subtitle={entry.section ?? null}
                        onSelect={() => go(entry.href)}
                      />
                    ))}
                  </CommandGroup>
                ) : null}

                <EverythingResults
                  term={term}
                  query={query}
                  isSearching={isSearching}
                  hasNavMatches={matchedNav.length > 0}
                  onSelect={go}
                  onScope={setScope}
                />
              </>
            )}
          </CommandList>

          <PaletteFooter scoped={scope !== null} />
        </Command>
      </CommandDialog>
    </CommandPaletteContext.Provider>
  )
}

function ScopeChip({
  group,
  onClear,
}: {
  group: SearchGroupKey
  onClear: () => void
}) {
  const Icon = GROUP_ICON[group]

  return (
    <span className="flex h-6 shrink-0 items-center gap-1.5 rounded-md bg-muted pr-1 pl-2 text-xs font-medium">
      <HugeiconsIcon
        icon={Icon}
        strokeWidth={2}
        className="size-3.5 text-muted-foreground"
      />
      {SEARCH_GROUP_LABEL[group]}
      <button
        type="button"
        onClick={onClear}
        aria-label="Sair do grupo"
        className="flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3" />
      </button>
    </span>
  )
}

function GroupHeading({ label, total }: { label: string; total?: number }) {
  return (
    <span className="flex items-center justify-between gap-2">
      {label}
      {total === undefined ? null : (
        <span className="tabular-nums opacity-70">{total}</span>
      )}
    </span>
  )
}

function EverythingResults({
  term,
  query,
  isSearching,
  hasNavMatches,
  onSelect,
  onScope,
}: {
  term: string
  query: string
  isSearching: boolean
  hasNavMatches: boolean
  onSelect: (href: string) => void
  onScope: (group: SearchGroupKey) => void
}) {
  const { data, isLoading, error } = useSearchEverything(term, isSearching)
  const { tooShort, waiting } = searchPhase(query, term)

  if (!isSearching) {
    return null
  }

  // An empty term means one of two opposite things — too short to ever be
  // searched, or long enough but not settled yet. Only the second is work in
  // progress; showing a skeleton for the first is a placeholder that never
  // resolves, because the query never runs.
  if (tooShort) {
    return hasNavMatches ? null : <TooShortHint />
  }

  if (waiting || isLoading) {
    return <ResultsSkeleton />
  }

  if (error) {
    return <ErrorLine message={error.message} />
  }

  const groups = data?.groups ?? []

  if (groups.length === 0) {
    return hasNavMatches ? null : <NoResults />
  }

  return groups.map((group) => (
    <CommandGroup
      key={group.key}
      heading={
        <GroupHeading
          label={SEARCH_GROUP_LABEL[group.key]}
          total={group.total}
        />
      }
    >
      {group.items.map((hit) => (
        <PaletteRow
          key={hit.id}
          value={hit.id}
          icon={GROUP_ICON[group.key]}
          title={hit.title}
          subtitle={hit.subtitle}
          meta={hit.meta}
          onSelect={() => onSelect(hit.href)}
        />
      ))}
      {group.total > group.items.length ? (
        <CommandItem
          value={`more:${group.key}`}
          onSelect={() => onScope(group.key)}
          className="h-8 gap-2 pl-11 text-xs text-muted-foreground"
        >
          <span>Ver todos os {group.total}</span>
          <CommandShortcut className="tracking-normal">
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              strokeWidth={2}
              className="size-3.5"
            />
          </CommandShortcut>
        </CommandItem>
      ) : null}
    </CommandGroup>
  ))
}

function ScopeResults({
  group,
  term,
  query,
  onSelect,
}: {
  group: SearchGroupKey
  term: string
  query: string
  onSelect: (href: string) => void
}) {
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSearchGroup(term, group)
  const { tooShort, waiting } = searchPhase(query, term)

  // An emptied box is a prompt to type, not a search that found nothing.
  if (tooShort || query.trim() === "") {
    return <TooShortHint />
  }

  if (waiting || isLoading) {
    return <ResultsSkeleton />
  }

  if (error) {
    return <ErrorLine message={error.message} />
  }

  const items = data?.pages.flatMap((page) => page.items) ?? []

  if (items.length === 0) {
    return <NoResults />
  }

  return (
    <CommandGroup
      heading={
        <GroupHeading
          label={SEARCH_GROUP_LABEL[group]}
          total={data?.pages[0]?.total}
        />
      }
    >
      {items.map((hit) => (
        <PaletteRow
          key={hit.id}
          value={hit.id}
          icon={GROUP_ICON[group]}
          title={hit.title}
          subtitle={hit.subtitle}
          meta={hit.meta}
          onSelect={() => onSelect(hit.href)}
        />
      ))}
      {hasNextPage ? (
        <CommandItem
          value="load-more"
          disabled={isFetchingNextPage}
          onSelect={() => void fetchNextPage()}
          className="h-8 justify-center gap-2 text-xs text-muted-foreground"
        >
          {isFetchingNextPage ? (
            <Spinner className="size-3.5" aria-hidden />
          ) : (
            "Carregar mais"
          )}
        </CommandItem>
      ) : null}
    </CommandGroup>
  )
}

/** One row shape for navigation and for every kind of result: an icon down the
 *  left edge to anchor the eye, the name, what it belongs to, and whatever
 *  number or date the row is worth. */
function PaletteRow({
  value,
  icon: Icon,
  title,
  subtitle,
  meta,
  onSelect,
}: {
  value: string
  icon: IconSvgElement
  title: string
  subtitle?: SearchHit["subtitle"]
  meta?: SearchHit["meta"]
  onSelect: () => void
}) {
  return (
    <CommandItem value={value} onSelect={onSelect} className="h-12 gap-3 px-3">
      <HugeiconsIcon
        icon={Icon}
        strokeWidth={2}
        className="size-4.5 shrink-0 text-muted-foreground group-data-selected/command-item:text-foreground"
      />

      <span className="min-w-0 flex-1">
        <span className="block truncate">{title}</span>
        {subtitle ? (
          <span className="block truncate text-xs text-muted-foreground">
            {subtitle}
          </span>
        ) : null}
      </span>

      {/* No per-row enter hint: the arrow keys run down this list constantly,
          and swapping the date for a key cap on every step is a flicker. The
          footer says it once. */}
      <CommandShortcut className="tracking-normal tabular-nums">
        {meta}
      </CommandShortcut>
    </CommandItem>
  )
}

function PaletteFooter({ scoped }: { scoped: boolean }) {
  return (
    <div className="hidden h-10 shrink-0 items-center gap-4 border-t px-3 text-xs text-muted-foreground md:flex">
      <span className="flex items-center gap-1.5">
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
        Navegar
      </span>
      <span className="flex items-center gap-1.5">
        <Kbd>⏎</Kbd>
        Abrir
      </span>
      <span className="ml-auto flex items-center gap-1.5">
        <Kbd>Esc</Kbd>
        {scoped ? "Voltar" : "Fechar"}
      </span>
    </div>
  )
}

function ResultsSkeleton() {
  return (
    <div aria-busy className="p-1">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex h-12 items-center gap-3 px-3">
          <Skeleton className="size-4.5 shrink-0 rounded-sm" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5" style={{ width: `${9 - index}rem` }} />
            <Skeleton className="h-3" style={{ width: `${6 + index}rem` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** `term` is empty both before the debounce settles and when the query is too
 *  short to ever run — the same value standing for two opposite states. */
function searchPhase(query: string, term: string) {
  const trimmed = query.trim()

  return {
    tooShort: trimmed.length > 0 && trimmed.length < MIN_SEARCH_LENGTH,
    waiting: trimmed.length >= MIN_SEARCH_LENGTH && term === "",
  }
}

function TooShortHint() {
  return (
    <p className="px-3 py-8 text-center text-sm text-muted-foreground">
      Digite ao menos {MIN_SEARCH_LENGTH} caracteres para buscar.
    </p>
  )
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p className="px-3 py-8 text-center text-sm text-muted-foreground">
      {message}
    </p>
  )
}

function NoResults() {
  return (
    <Empty className="border-0 py-8">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon
            icon={SearchIcon}
            strokeWidth={2}
            className="text-muted-foreground"
          />
        </EmptyMedia>
      </EmptyHeader>
      <EmptyDescription>Nenhum resultado encontrado.</EmptyDescription>
    </Empty>
  )
}

export function CommandPaletteTrigger({ className }: { className?: string }) {
  const { open } = useCommandPalette()

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "flex h-9 w-full items-center gap-2 rounded-md border bg-input/20 px-2.5 text-left text-sm text-muted-foreground transition-colors duration-150 outline-none hover:bg-input/40 focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        className
      )}
    >
      <HugeiconsIcon
        icon={SearchIcon}
        strokeWidth={2}
        className="size-4 shrink-0"
      />
      <span className="flex-1">Buscar</span>
      {/* A phone has no F to press. */}
      <Kbd className="max-md:hidden">F</Kbd>
    </button>
  )
}
