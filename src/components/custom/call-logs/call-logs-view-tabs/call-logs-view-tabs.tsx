import * as React from "react";
import { ChevronDown, GripVertical, Loader2, Lock, Plus, X } from "lucide-react";

import { cn } from "../../../../lib/utils";
import { buttonVariants } from "../../../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../ui/dropdown-menu";
import type { CallLogsViewTab, CallLogsViewTabsProps } from "./types";

const TAB_GAP_PX = 8;
// Drag auto-scroll: distance from a list edge that triggers it, and speed.
const EDGE_PX = 48;
const SCROLL_STEP_PX = 12;
const DEFAULT_MAX_VISIBLE_PRESETS = 3;
const REORDER_ERROR_TEXT =
  "Could not save your tab changes. Please try again.";

/** Shared remove (×) control — inline tabs hide it until hover/focus only on devices that can hover. */
function RemoveTabButton({
  label,
  onRemove,
  className,
}: {
  label: string;
  onRemove: () => void;
  className?: string;
}) {
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Remove ${label} view`}
      onClick={(event) => {
        event.stopPropagation();
        onRemove();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          onRemove();
        }
      }}
      className={cn(
        "flex items-center rounded-full p-0.5 hover:bg-semantic-bg-hover",
        className
      )}
    >
      <X className="size-3" aria-hidden="true" />
    </span>
  );
}

/** Reorderable in the "More" dropdown; anything else (e.g. "All") is fixed. */
const isMovable = (tab: CallLogsViewTab) => !!(tab.removable || tab.isDefault);
const canRemove = (tab: CallLogsViewTab) => !!tab.removable && !tab.isDefault;

/** Moves `fromId` to `toId`'s position. */
function moveTab(list: CallLogsViewTab[], fromId: string, toId: string) {
  const from = list.findIndex((tab) => tab.id === fromId);
  const to = list.findIndex((tab) => tab.id === toId);
  if (from === -1 || to === -1 || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** `movable` in the draft's order: deleted ids drop out, new views go last. */
function applyDraft(draftIds: string[] | null, movable: CallLogsViewTab[]) {
  if (!draftIds) return movable;
  const rank = (tab: CallLogsViewTab) => {
    const index = draftIds.indexOf(tab.id);
    return index === -1 ? draftIds.length : index;
  };
  return [...movable].sort((a, b) => rank(a) - rank(b));
}

/** The full tabs array with movable slots refilled in order; fixed tabs stay put. */
function withMovableOrder(
  tabs: CallLogsViewTab[],
  ordered: CallLogsViewTab[]
) {
  let next = 0;
  return tabs.map((tab) => (isMovable(tab) ? ordered[next++] : tab));
}

/** A dialog opened from the dropdown (e.g. delete confirmation) must not close it. */
const isInsideDialog = (target: EventTarget | null) =>
  target instanceof Element &&
  !!target.closest('[role="dialog"], [role="alertdialog"]');

const TAB_BUTTON_CLASS =
  "group flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 text-sm font-semibold";
const TAB_ACTIVE_CLASS =
  "bg-semantic-info-surface text-semantic-text-secondary";
const TAB_INACTIVE_CLASS =
  "text-semantic-text-muted hover:bg-semantic-bg-hover";

function TabButton({
  tab,
  isActive,
  onTabChange,
  onRemoveTab,
}: {
  tab: CallLogsViewTab;
  isActive: boolean;
  onTabChange: (id: string) => void;
  onRemoveTab?: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={() => onTabChange(tab.id)}
      className={cn(
        TAB_BUTTON_CLASS,
        isActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS
      )}
    >
      {tab.label}
      {canRemove(tab) && (
        <RemoveTabButton
          label={tab.label}
          onRemove={() => onRemoveTab?.(tab.id)}
          className="flex [@media(hover)]:hidden [@media(hover)]:group-hover:flex [@media(hover)]:group-focus-within:flex"
        />
      )}
    </button>
  );
}

/**
 * CallLogsViewTabs renders the Call Logs page's view switcher: built-in views
 * (e.g. "All") alongside user-saved filter presets, which can be removed
 * individually via a close icon that appears on hovering (or keyboard-focusing)
 * the tab — it stays hidden the rest of the time.
 *
 * How many tabs fit inline is measured, not fixed: an off-screen copy of every
 * tab supplies natural widths, and as many as fit the row's real width render
 * inline (the first tab always does) while the rest collapse into a "More (N)"
 * dropdown. A ResizeObserver watches both the row and that off-screen copy, so
 * the count re-settles on viewport resize and on anything that changes label
 * widths — a late-loading webfont, browser zoom, a renamed preset — with no
 * breakpoint-specific markup.
 *
 * An optional `maxVisiblePresets` can cap the inline removable tabs (useful for
 * pin-based tab customization or SSR fallbacks).
 *
 * @example
 * ```tsx
 * <CallLogsViewTabs
 *   tabs={[
 *     { id: "all", label: "All" },
 *     { id: "preset-1", label: "Connected", removable: true },
 *   ]}
 *   activeTabId="all"
 *   onTabChange={setActiveTabId}
 *   onRemoveTab={removePreset}
 * />
 * ```
 */
const CallLogsViewTabs = React.forwardRef(
  (
    {
      tabs,
      activeTabId,
      onTabChange,
      onRemoveTab,
      maxVisiblePresets,
      onReorderTabs,
      onAddNew,
      addNewLabel = "Add new",
      className,
      ...props
    }: CallLogsViewTabsProps,
    ref: React.Ref<HTMLDivElement>
  ) => {
    const rowRef = React.useRef<HTMLDivElement>(null);
    const measureRowRef = React.useRef<HTMLDivElement>(null);
    const tabWidthRefs = React.useRef(new Map<string, HTMLButtonElement>());
    const moreWidthRef = React.useRef<HTMLButtonElement>(null);
    const [visibleCount, setVisibleCount] = React.useState(tabs.length);
    // Whether the row has a real width to measure against. Drives the measuring
    // clone: mounting it where nothing can be measured (SSR, jsdom) buys
    // nothing and duplicates every tab label in the query tree.
    const [canMeasure, setCanMeasure] = React.useState(false);

    // Ref to keep recompute stable and avoid destroying/rebuilding the observer on every render.
    const tabsRef = React.useRef(tabs);

    // Reordering lives in the More dropdown, so it must open even when every tab fits.
    const alwaysShowMore = !!onReorderTabs;

    const recompute = React.useCallback(() => {
      const row = rowRef.current;
      const currentTabs = tabsRef.current;
      if (!row || currentTabs.length === 0) return;

      const rowWidth = row.clientWidth;
      setCanMeasure(rowWidth > 0);
      // Measured from a "More (N)" whose N is the total tab count — the widest
      // the trigger can ever get — so the reservation never comes up short.
      const moreWidth = moreWidthRef.current?.offsetWidth ?? 0;

      // When maxVisiblePresets is explicitly specified, or when unmeasured
      // (rowWidth === 0, such as in jsdom / SSR), use maxVisiblePresets (defaulting to 3).
      // When rowWidth > 0 and maxVisiblePresets is not specified, tabs dynamically
      // fill as much width as available without a fixed preset limit.
      const presetLimit =
        maxVisiblePresets !== undefined
          ? maxVisiblePresets
          : rowWidth === 0
            ? DEFAULT_MAX_VISIBLE_PRESETS
            : undefined;

      let used = 0;
      let count = 0;
      let removableCount = 0;

      for (const tab of currentTabs) {
        if (
          presetLimit !== undefined &&
          tab.removable &&
          removableCount >= presetLimit
        ) {
          break;
        }

        const width = tabWidthRefs.current.get(tab.id)?.offsetWidth ?? 0;
        const withTab = used + (count > 0 ? TAB_GAP_PX : 0) + width;
        const spaceForMore =
          alwaysShowMore || count + 1 < currentTabs.length
            ? TAB_GAP_PX + moreWidth
            : 0;

        // The first tab (e.g. "All") stays inline even if it alone overflows a
        // very narrow row — an empty tab strip is worse than a clipped one.
        if (rowWidth > 0 && count > 0 && withTab + spaceForMore > rowWidth) {
          break;
        }

        used = withTab;
        count += 1;
        if (tab.removable) {
          removableCount += 1;
        }
      }
      setVisibleCount(count);
    }, [maxVisiblePresets, alwaysShowMore]);

    // Anything that changes a rendered label's width has to re-trigger
    // measurement; identity of `tab` alone would fire on every render.
    const tabsSignature = React.useMemo(
      () =>
        tabs
          .map(
            (tab) =>
              `${tab.id}:${tab.label}:${!!tab.removable}:${!!tab.isDefault}`
          )
          .join("|"),
      [tabs]
    );

    // Layout (not passive) effect so the corrected count paints in the same
    // frame — otherwise an overflowing row flashes before collapsing.
    React.useLayoutEffect(() => {
      tabsRef.current = tabs;
      recompute();
    }, [recompute, tabs, tabsSignature, canMeasure]);

    React.useEffect(() => {
      if (typeof ResizeObserver === "undefined") return;
      const row = rowRef.current;
      const measureRow = measureRowRef.current;
      if (!row) return;

      const observer = new ResizeObserver(() => recompute());
      observer.observe(row);
      if (measureRow) {
        observer.observe(measureRow);
      }

      return () => observer.disconnect();
    }, [recompute]);

    const [dragId, setDragId] = React.useState<string | null>(null);

    const [overId, setOverId] = React.useState<string | null>(null);
    const listRef = React.useRef<HTMLDivElement>(null);
    const endDrag = () => {
      setDragId(null);
      setOverId(null);
    };

    // The dropdown is controlled so "Done" can be told apart from every other
    // way of closing it: only "Done" saves the draft order.
    const [open, setOpen] = React.useState(false);
    const [draftIds, setDraftIds] = React.useState<string[] | null>(null);
    const [saving, setSaving] = React.useState(false);
    const [saveFailed, setSaveFailed] = React.useState(false);
    // A ref, so a double click can't start a second request before re-render.
    const savingRef = React.useRef(false);

    const movableTabs = tabs.filter(isMovable);
    const draftTabs = applyDraft(draftIds, movableTabs);

    const closeMenu = () => {
      setOpen(false);
      setDraftIds(null);
      setSaveFailed(false);
    };

    const reorder = (fromId: string, toId: string) => {
      if (savingRef.current) return;
      const next = moveTab(draftTabs, fromId, toId);
      if (next !== draftTabs) setDraftIds(next.map((tab) => tab.id));
    };

    const save = async () => {
      if (savingRef.current) return;
      const unchanged = draftTabs.every(
        (tab, index) => tab.id === movableTabs[index].id
      );
      if (unchanged) return closeMenu();
      savingRef.current = true;
      setSaving(true);
      setSaveFailed(false);
      try {
        await onReorderTabs?.(withMovableOrder(tabs, draftTabs));
        closeMenu();
      } catch {
        setSaveFailed(true);
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    };

    const showMore =
      tabs.length > visibleCount || (alwaysShowMore && movableTabs.length > 0);

    // Without this reset the menu would reopen by itself when an unmounted
    // trigger comes back.
    React.useEffect(() => {
      if (!showMore) closeMenu();
    }, [showMore]);

    // Rows handle their own drops. Anywhere else above or below the list (header,
    // footer, past the menu) means "move to the top/bottom".
    React.useEffect(() => {
      if (!dragId) return;
      const onOutside = (event: DragEvent) => {
        const list = listRef.current;
        if (!list) return;
        const { top, bottom } = list.getBoundingClientRect();
        // Native auto-scroll is unreliable: without this the top visible row
        // looks like the first one while earlier rows are still scrolled away.
        if (event.type === "dragover") {
          if (event.clientY < top + EDGE_PX) list.scrollTop -= SCROLL_STEP_PX;
          else if (event.clientY > bottom - EDGE_PX)
            list.scrollTop += SCROLL_STEP_PX;
        }
        if (event.defaultPrevented) return; // a row already handled it
        // 4px = the list's p-1 padding, which has no row to drop on.
        const above = event.clientY <= top + 4;
        if (!above && event.clientY < bottom - 4) return;
        const target = draftTabs[above ? 0 : draftTabs.length - 1];
        if (!target) return;
        event.preventDefault();
        if (event.type === "drop") {
          reorder(dragId, target.id);
          endDrag();
        } else {
          list.scrollTop = above ? 0 : list.scrollHeight;
          setOverId(target.id);
        }
      };
      document.addEventListener("dragover", onOutside);
      document.addEventListener("drop", onOutside);
      return () => {
        document.removeEventListener("dragover", onOutside);
        document.removeEventListener("drop", onOutside);
      };
    }, [dragId, draftTabs]);

    if (tabs.length === 0) {
      return (
        <div
          ref={ref}
          className={cn("relative flex min-w-0 max-w-full flex-1", className)}
          {...props}
        />
      );
    }

    const visibleTabs = tabs.slice(0, visibleCount);
    const overflowTabs = tabs.slice(visibleCount);
    const isOverflowActive = overflowTabs.some((tab) => tab.id === activeTabId);
    const menuTabs = onReorderTabs ? draftTabs : overflowTabs;
    const hasActions = !!(onReorderTabs || onAddNew);

    return (
      <div
        ref={ref}
        className={cn("relative flex min-w-0 max-w-full flex-1", className)}
        {...props}
      >
        {/* Off-screen hidden clone used for exact `offsetWidth` calculation by ResizeObserver. */}
        {canMeasure && (
          <div
            ref={measureRowRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 flex h-0 w-max items-center gap-2 overflow-hidden"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                ref={(el) => {
                  if (el) tabWidthRefs.current.set(tab.id, el);
                  else tabWidthRefs.current.delete(tab.id);
                }}
                type="button"
                disabled
                tabIndex={-1}
                className={TAB_BUTTON_CLASS}
              >
                {tab.label}
                {canRemove(tab) && (
                  <span className="flex items-center rounded-full p-0.5">
                    <X className="size-3" aria-hidden="true" />
                  </span>
                )}
              </button>
            ))}
            <button
              ref={moreWidthRef}
              type="button"
              disabled
              tabIndex={-1}
              className={TAB_BUTTON_CLASS}
            >
              More ({tabs.length})
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div
          ref={rowRef}
          className="flex min-w-0 max-w-full flex-1 items-center gap-2 overflow-hidden"
        >
          {visibleTabs.map((tab) => (
            <TabButton
              key={tab.id}
              tab={tab}
              isActive={tab.id === activeTabId}
              onTabChange={onTabChange}
              onRemoveTab={onRemoveTab}
            />
          ))}

          {showMore && (
            <DropdownMenu
              open={open}
              onOpenChange={(next) => {
                if (next) setOpen(true);
                else if (!savingRef.current) closeMenu();
              }}
            >
              <DropdownMenuTrigger asChild>
                {/* No aria-label: the visible "More" / "More (N)" text is the accessible name, and Radix supplies aria-haspopup/aria-expanded. */}
                <button
                  type="button"
                  className={cn(
                    TAB_BUTTON_CLASS,
                    isOverflowActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS
                  )}
                >
                  {overflowTabs.length > 0
                    ? `More (${overflowTabs.length})`
                    : "More"}
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                onInteractOutside={(event) => {
                  if (isInsideDialog(event.target)) event.preventDefault();
                }}
                className={cn(
                  "w-56 overflow-hidden p-0",
                  onReorderTabs && "w-[360px]",
                  hasActions &&
                    "flex max-h-[min(25rem,var(--radix-dropdown-menu-content-available-height))] flex-col"
                )}
              >
                {onReorderTabs && (
                  <div className="shrink-0 border-b border-solid border-semantic-border-layout px-3 py-2.5 text-xs text-semantic-text-muted">
                    Drag to reorder. The top{" "}
                    {maxVisiblePresets ?? DEFAULT_MAX_VISIBLE_PRESETS} show as
                    tabs.
                  </div>
                )}
                <div
                  ref={listRef}
                  className={cn(
                    "max-h-[340px] overflow-y-auto p-1",
                    hasActions && "min-h-0 flex-1"
                  )}
                >
                  {menuTabs.map((tab, index) => {
                    const removeShown = canRemove(tab) && !!onRemoveTab;
                    // The drop line sits on the edge where the dragged row will land.
                    const dragIndex = menuTabs.findIndex(
                      (t) => t.id === dragId
                    );
                    const isDropTarget =
                      dragIndex !== -1 &&
                      overId === tab.id &&
                      dragId !== tab.id;
                    return (
                      <DropdownMenuItem
                        key={tab.id}
                        onSelect={() => onTabChange(tab.id)}
                        onKeyDown={(event) => {
                          if (
                            onReorderTabs &&
                            event.altKey &&
                            (event.key === "ArrowUp" ||
                              event.key === "ArrowDown")
                          ) {
                            event.preventDefault();
                            const step = event.key === "ArrowUp" ? -1 : 1;
                            const target = menuTabs[index + step];
                            if (!target) return;
                            const item = event.currentTarget;
                            reorder(tab.id, target.id);
                            // Moving the DOM node can drop focus.
                            requestAnimationFrame(() => item.focus());
                          } else if (event.key === "Delete" && removeShown) {
                            onRemoveTab?.(tab.id);
                          }
                        }}
                        onDragOver={(event) => {
                          if (!dragId) return;
                          event.preventDefault();
                          setOverId(tab.id);
                        }}
                        onDrop={(event) => {
                          if (!dragId) return;
                          event.preventDefault();
                          reorder(dragId, tab.id);
                          endDrag();
                        }}
                        className={cn(
                          tab.id === activeTabId && "bg-semantic-bg-ui",
                          onReorderTabs &&
                            "border-x-0 border-y-2 border-solid border-transparent",
                          isDropTarget &&
                            (dragIndex < index
                              ? "border-b-semantic-primary"
                              : "border-t-semantic-primary"),
                          dragId === tab.id && "opacity-40"
                        )}
                        suffix={
                          tab.count !== undefined ||
                          tab.isDefault ||
                          removeShown ? (
                            <span className="flex items-center gap-2">
                              {tab.count !== undefined && (
                                <span>{tab.count}</span>
                              )}
                              {tab.isDefault && (
                                <span
                                  role="img"
                                  aria-label="Default view, cannot be removed"
                                  className="flex p-0.5 opacity-50"
                                >
                                  <Lock
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </span>
                              )}
                              {removeShown && (
                                <RemoveTabButton
                                  label={tab.label}
                                  onRemove={() => onRemoveTab?.(tab.id)}
                                />
                              )}
                            </span>
                          ) : undefined
                        }
                      >
                        {onReorderTabs && (
                          // shortcut: native HTML drag and drop has patchy touch support; switch to pointer events if touch reordering is required.
                          <span
                            draggable
                            data-testid={`drag-handle-${tab.id}`}
                            aria-hidden="true"
                            title="Drag to reorder"
                            onClick={(event) => event.stopPropagation()}
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move";
                              // Firefox won't start a drag without data.
                              event.dataTransfer.setData("text/plain", tab.id);
                              const row = event.currentTarget.parentElement;
                              if (row) {
                                event.dataTransfer.setDragImage?.(row, 16, 16);
                              }
                              setDragId(tab.id);
                            }}
                            onDragEnd={endDrag}
                            className="flex size-7 shrink-0 cursor-grab items-center justify-center rounded text-semantic-text-muted hover:bg-semantic-bg-hover active:cursor-grabbing"
                          >
                            <GripVertical className="size-4" />
                          </span>
                        )}
                        {tab.label}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
                {saveFailed && (
                  <div
                    role="alert"
                    className="shrink-0 px-3 py-2 text-xs text-semantic-error-primary"
                  >
                    {REORDER_ERROR_TEXT}
                  </div>
                )}
                {hasActions && (
                  <div className="flex shrink-0 items-center gap-2 border-t border-solid border-semantic-border-layout px-3 py-2.5">
                    {onAddNew && (
                      <DropdownMenuItem
                        onSelect={onAddNew}
                        className={cn(
                          buttonVariants({ variant: "link" }),
                          "cursor-pointer px-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-transparent focus:text-semantic-text-link focus:underline"
                        )}
                      >
                        {/* Elements, not strings: DropdownMenuItem would stretch a bare string. */}
                        <Plus className="size-3" aria-hidden="true" />
                        <span>{addNewLabel}</span>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      disabled={saving}
                      aria-busy={saving}
                      onSelect={(event) => {
                        // Stay open until the save succeeds.
                        event.preventDefault();
                        void save();
                      }}
                      className={cn(
                        buttonVariants(),
                        "ml-auto cursor-pointer focus-visible:ring-0 focus-visible:ring-offset-0 focus:bg-semantic-primary-hover focus:text-semantic-text-inverted"
                      )}
                    >
                      {saving && (
                        <Loader2
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <span>Done</span>
                    </DropdownMenuItem>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    );
  }
);
CallLogsViewTabs.displayName = "CallLogsViewTabs";

export { CallLogsViewTabs };
