"use client";

import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type Variants,
} from "framer-motion";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { MenuItemHighlight } from "@/components/ui/MenuItemHighlight";
import { EASE_OUT } from "@/lib/ease";
import { type DismissReason, useDismiss } from "@/lib/hooks/use-dismiss";
import { type ListboxRow, useListbox } from "@/lib/hooks/use-listbox";
import "./select.css";

const UNFOLD_SPRING = {
  type: "spring",
  visualDuration: 0.2,
  bounce: 0.12,
} as const;
const UNFOLD_EXIT = { duration: 0.15, ease: EASE_OUT } as const;
const INSTANT = { duration: 0 } as const;
const LABEL_IN = { duration: 0.18, ease: EASE_OUT } as const;
const LABEL_OUT = { duration: 0.12, ease: EASE_OUT } as const;

const TRIGGER_RADIUS = 12;
const PANEL_RADIUS = 14;
const GAP = 6;
const LIP = 8;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const ITEM_VARIANTS: Variants = {
  hidden: (instant = false) => ({
    opacity: 0,
    y: -4,
    transition: instant ? INSTANT : { duration: 0.08, ease: EASE_OUT },
  }),
  show: (instant = false) => ({
    opacity: 1,
    y: 0,
    transition: instant ? INSTANT : { duration: 0.12, ease: EASE_OUT },
  }),
};

type Placement = "bottom" | "top";

interface SelectContextValue {
  value: string | undefined;
  open: boolean;
  setOpen: (open: boolean, instant?: boolean) => void;
  select: (value: string, instant?: boolean) => void;
  register: (value: string, label: string, disabled: boolean) => void;
  unregister: (value: string) => void;
  labelFor: (value: string | undefined) => string | undefined;
  rows: ListboxRow[];
  close: (instant?: boolean) => void;
  instant: boolean;
  reduce: boolean;
  progress: MotionValue<number>;
  triggerId: string;
  listId: string;
  panelRef: RefObject<HTMLDivElement | null>;
  disabled: boolean;
  hasError: boolean;
  required: boolean;
  placement: Placement;
  setPlacement: (p: Placement) => void;
}

const SelectContext = createContext<SelectContextValue | null>(null);

interface ActiveOption {
  activeId: string | undefined;
  glide: boolean;
  setActive: (id: string) => void;
}

const ActiveOptionContext = createContext<ActiveOption>({
  activeId: undefined,
  glide: true,
  setActive: () => {},
});

function useSelectContext(component: string) {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error(`${component} must be used within <Select>`);
  return ctx;
}

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export interface SelectProps {
  id?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  hasError?: boolean;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Select({
  id,
  value,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  hasError = false,
  required = false,
  className,
  children,
}: SelectProps) {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const triggerId = id ?? `${baseId}-trigger`;
  const listId = `${baseId}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internal, setInternal] = useState(defaultValue);
  const [labels, setLabels] = useState<
    Map<string, { label: string; disabled: boolean }>
  >(new Map());
  const [placement, setPlacement] = useState<Placement>("bottom");
  const [instant, setInstant] = useState(false);

  const controlled = value !== undefined;
  const current = controlled ? value : internal;
  const openControlled = openProp !== undefined;
  const open = openControlled ? openProp : internalOpen;
  const progress = useMotionValue(open ? 1 : 0);

  const setOpen = useCallback(
    (next: boolean, now = false) => {
      if (next !== open) {
        setInstant(now);
      }
      if (!openControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange, openControlled, open],
  );

  const close = useCallback(
    (now = false) => {
      const trigger = document.getElementById(triggerId);
      const active = document.activeElement;
      if (
        (rootRef.current?.contains(active) || panelRef.current?.contains(active)) &&
        active !== trigger
      ) {
        trigger?.focus();
      }
      setOpen(false, now);
    },
    [triggerId, setOpen],
  );

  const select = useCallback(
    (next: string, now = false) => {
      if (!controlled) setInternal(next);
      onValueChange?.(next);
      close(now);
    },
    [controlled, onValueChange, close],
  );

  const register = useCallback((v: string, label: string, isDisabled: boolean) => {
    setLabels((m) => {
      const entry = m.get(v);
      if (entry?.label === label && entry.disabled === isDisabled) return m;
      return new Map(m).set(v, { label, disabled: isDisabled });
    });
  }, []);

  const unregister = useCallback((v: string) => {
    setLabels((m) => {
      if (!m.has(v)) return m;
      const next = new Map(m);
      next.delete(v);
      return next;
    });
  }, []);

  useEffect(() => {
    const animation = animate(
      progress,
      open ? 1 : 0,
      instant ? INSTANT : reduce ? { duration: 0.12 } : open ? UNFOLD_SPRING : UNFOLD_EXIT,
    );
    return () => animation.stop();
  }, [open, progress, reduce, instant]);

  const dismiss = useCallback(
    (reason: DismissReason) => (reason === "escape" ? close(true) : setOpen(false)),
    [close, setOpen],
  );
  useDismiss(open, dismiss, rootRef, {
    ignore: (target) => Boolean(panelRef.current?.contains(target)),
  });

  const rows = useMemo(
    () =>
      Array.from(labels, ([rowId, entry]) => ({
        id: rowId,
        label: entry.label,
        disabled: entry.disabled,
      })),
    [labels],
  );

  const ctx = useMemo<SelectContextValue>(
    () => ({
      value: current,
      open,
      setOpen,
      select,
      register,
      unregister,
      labelFor: (v) => (v === undefined ? undefined : labels.get(v)?.label),
      rows,
      close,
      instant,
      reduce,
      progress,
      triggerId,
      listId,
      panelRef,
      disabled,
      hasError,
      required,
      placement,
      setPlacement,
    }),
    [
      current,
      open,
      setOpen,
      select,
      register,
      unregister,
      labels,
      rows,
      close,
      instant,
      reduce,
      progress,
      triggerId,
      listId,
      panelRef,
      disabled,
      hasError,
      required,
      placement,
    ],
  );

  const hasValue = Boolean(current);

  return (
    <SelectContext.Provider value={ctx}>
      <div
        ref={rootRef}
        className={cx(
          "vitalia-select-root",
          open && "is-open",
          hasValue && "has-value",
          hasError && "has-error",
          className,
        )}
      >
        {children}
      </div>
    </SelectContext.Provider>
  );
}

export interface SelectTriggerProps {
  variant?: "default" | "floating";
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
  children: ReactNode;
}

export function SelectTrigger({
  variant = "default",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  children,
}: SelectTriggerProps) {
  const ctx = useSelectContext("SelectTrigger");
  const isTop = ctx.placement === "top";
  const nearRadius = useTransform(
    ctx.progress,
    [0, 0.2, 0.4, 1],
    [TRIGGER_RADIUS, 0, 0, TRIGGER_RADIUS],
  );
  const rotate = useTransform(ctx.progress, (p) =>
    ctx.reduce ? (ctx.open ? 180 : 0) : Math.min(1, Math.max(0, p)) * 180,
  );

  return (
    <motion.button
      type="button"
      id={ctx.triggerId}
      disabled={ctx.disabled}
      aria-haspopup="listbox"
      aria-expanded={ctx.open}
      aria-controls={ctx.listId}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-invalid={ctx.hasError || undefined}
      aria-required={ctx.required || undefined}
      onClick={(event) => ctx.setOpen(!ctx.open, event.detail === 0)}
      onKeyDown={(event) => {
        if (!ctx.open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          event.preventDefault();
          ctx.setOpen(true, true);
        }
      }}
      style={{
        borderTopLeftRadius: ctx.reduce || !isTop ? TRIGGER_RADIUS : nearRadius,
        borderTopRightRadius: ctx.reduce || !isTop ? TRIGGER_RADIUS : nearRadius,
        borderBottomLeftRadius: ctx.reduce || isTop ? TRIGGER_RADIUS : nearRadius,
        borderBottomRightRadius: ctx.reduce || isTop ? TRIGGER_RADIUS : nearRadius,
      }}
      className={cx(
        "vitalia-select-trigger",
        variant === "floating" && "is-floating",
        ctx.hasError && "has-error",
        className,
      )}
    >
      {children}
      <motion.span
        aria-hidden="true"
        style={{ rotate }}
        className="vitalia-select-chevron"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </motion.span>
    </motion.button>
  );
}

export interface SelectValueProps {
  placeholder?: string;
  className?: string;
}

export function SelectValue({ placeholder = "", className }: SelectValueProps) {
  const ctx = useSelectContext("SelectValue");
  const label = ctx.labelFor(ctx.value);
  const text = label ?? placeholder;
  const still = ctx.instant || ctx.reduce;
  const swap = ctx.instant ? INSTANT : ctx.reduce ? { duration: 0.12 } : LABEL_IN;

  return (
    <span className={cx("vitalia-select-value", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={text || "__empty__"}
          initial={still ? { opacity: 0 } : { opacity: 0, y: "70%", filter: "blur(2px)" }}
          animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
          exit={
            still
              ? { opacity: 0, transition: swap }
              : { opacity: 0, y: "-70%", filter: "blur(2px)", transition: LABEL_OUT }
          }
          transition={swap}
          className={cx(
            "vitalia-select-value-text",
            label ? "is-selected" : "is-placeholder",
          )}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export interface SelectContentProps {
  className?: string;
  children: ReactNode;
}

const emptySubscribe = () => () => {};

interface TriggerRect {
  left: number;
  width: number;
  top: number;
  bottom: number;
}

export function SelectContent({ className, children }: SelectContentProps) {
  const ctx = useSelectContext("SelectContent");
  const { panelRef, open, progress, reduce, setPlacement, triggerId } = ctx;
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [height, setHeight] = useState(0);
  const [triggerRect, setTriggerRect] = useState<TriggerRect | null>(null);
  const { activeId, onKeyDown, moveTo } = useListbox({
    open,
    rows: ctx.rows,
    selected: ctx.value,
    list: panelRef,
  });
  const [glide, setGlide] = useState(true);
  const active = useMemo<ActiveOption>(
    () => ({ activeId, glide, setActive: moveTo }),
    [activeId, glide, moveTo],
  );

  const [exiting, setExiting] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setExiting(true);
  }
  const present = open || exiting;
  useMotionValueEvent(progress, "animationComplete", () => {
    if (progress.get() === 0) setExiting(false);
  });

  useLayoutEffect(() => {
    const node = panelRef.current;
    if (!node || !present) return;
    const measure = () => setHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [panelRef, present]);

  useLayoutEffect(() => {
    if (!present) return;
    const updatePosition = () => {
      const trigger = document.getElementById(triggerId);
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      setTriggerRect({
        left: rect.left,
        width: rect.width,
        top: rect.top,
        bottom: rect.bottom,
      });
      if (open) {
        const node = panelRef.current;
        const h = node ? node.offsetHeight : 0;
        const below = window.innerHeight - rect.bottom;
        const above = rect.top;
        setPlacement(below < h + 16 && above > below ? "top" : "bottom");
      }
    };
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [present, open, triggerId, panelRef, setPlacement]);

  const isTop = ctx.placement === "top";
  const ready = height > 0 && !reduce;
  const fromY = ready ? (isTop ? GAP : -GAP) : 0;
  const detach = useTransform(progress, [0.4, 1], [0, 1]);
  const y = useTransform(detach, (d) => lerp(fromY, 0, d));
  const nearRadius = useTransform(detach, (d) => (ready ? PANEL_RADIUS * d : PANEL_RADIUS));
  const borderRadius = useTransform(nearRadius, (near) =>
    isTop
      ? `${PANEL_RADIUS}px ${PANEL_RADIUS}px ${near}px ${near}px`
      : `${near}px ${near}px ${PANEL_RADIUS}px ${PANEL_RADIUS}px`,
  );
  const clipPath = useTransform([progress, nearRadius], ([p, near]: number[]) => {
    if (!ready) return "none";
    const reveal = Math.min(1, Math.max(0, p));
    if (reveal === 1) return "none";
    const hidden = Math.max(0, (height - LIP) * (1 - reveal));
    const inset = isTop ? `${hidden}px 0 0 0` : `0 0 ${hidden}px 0`;
    const corners = isTop
      ? `${PANEL_RADIUS}px ${PANEL_RADIUS}px ${near}px ${near}px`
      : `${near}px ${near}px ${PANEL_RADIUS}px ${PANEL_RADIUS}px`;
    return `inset(${inset} round ${corners})`;
  });
  const opacity = useTransform(progress, reduce ? [0, 1] : [0, 0.12], [0, 1]);

  if (!hydrated) return null;

  const positionStyle = triggerRect
    ? isTop
      ? {
          left: triggerRect.left,
          width: triggerRect.width,
          bottom: window.innerHeight - triggerRect.top,
          top: "auto" as const,
        }
      : {
          left: triggerRect.left,
          width: triggerRect.width,
          top: triggerRect.bottom,
          bottom: "auto" as const,
        }
    : { left: -9999, top: -9999, width: 0 };

  return createPortal(
    <motion.div
      ref={panelRef}
      id={ctx.listId}
      role="listbox"
      aria-labelledby={ctx.triggerId}
      aria-hidden={!open}
      inert={!open}
      onKeyDown={(event) => {
        setGlide(false);
        if (event.key === "Tab") ctx.close(true);
        else onKeyDown(event);
      }}
      onPointerMove={(event) => {
        if (event.pointerType !== "touch") setGlide(true);
      }}
      style={{
        ...positionStyle,
        visibility: present ? undefined : "hidden",
        maxHeight: present ? undefined : 0,
        borderWidth: present ? undefined : 0,
        y,
        clipPath,
        borderRadius,
        opacity,
        pointerEvents: open ? "auto" : "none",
        marginTop: isTop ? 0 : GAP,
        marginBottom: isTop ? GAP : 0,
      }}
      className={cx(
        "vitalia-select-panel",
        isTop ? "is-top" : "is-bottom",
        className,
      )}
    >
      <ActiveOptionContext.Provider value={active}>
        <motion.div
          initial={false}
          animate={open ? "show" : "hidden"}
          className="vitalia-select-list"
        >
          {children}
        </motion.div>
      </ActiveOptionContext.Provider>
    </motion.div>,
    document.body,
  );
}

export interface SelectItemProps {
  value: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function SelectItem({
  value,
  disabled = false,
  className,
  children,
}: SelectItemProps) {
  const ctx = useSelectContext("SelectItem");
  const { register, unregister } = ctx;
  const { activeId, glide, setActive } = useContext(ActiveOptionContext);
  const selected = ctx.value === value;
  const active = activeId === value;
  const label = typeof children === "string" ? children : value;

  useLayoutEffect(() => {
    register(value, label, disabled);
  }, [register, value, label, disabled]);
  useLayoutEffect(() => () => unregister(value), [unregister, value]);

  return (
    <motion.div custom={ctx.instant} variants={ctx.reduce ? undefined : ITEM_VARIANTS}>
      <button
        type="button"
        role="option"
        aria-selected={selected}
        disabled={disabled}
        tabIndex={active ? 0 : -1}
        data-listbox-id={value}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch" && !disabled && !active) setActive(value);
        }}
        onClick={(event) => ctx.select(value, event.detail === 0)}
        className={cx(
          "vitalia-select-item",
          selected && "is-selected",
          className,
        )}
      >
        {active && !disabled ? (
          <MenuItemHighlight
            layoutId={`${ctx.listId}-highlight`}
            reduce={ctx.reduce}
            instant={!glide}
          />
        ) : null}
        <span className="vitalia-select-item-label">{children}</span>
        {selected ? (
          <svg
            aria-hidden="true"
            className="vitalia-select-check"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : null}
      </button>
    </motion.div>
  );
}
