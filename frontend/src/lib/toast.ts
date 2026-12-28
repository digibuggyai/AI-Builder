export type ToastKind = "success" | "error" | "info";
export type ToastAction = { label: string; run: () => void };
export type Toast = { id: number; kind: ToastKind; title: string; text?: string; action?: ToastAction };

type Listener = (toasts: Toast[]) => void;

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l(toasts);
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function push(kind: ToastKind, title: string, text?: string, action?: ToastAction) {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, kind, title, text, action }];
  emit();
  const mobile = typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;
  const long = kind === "error" || action;
  setTimeout(() => dismiss(id), long ? (mobile ? 5000 : 7000) : mobile ? 2200 : 3500);
  return id;
}

export const toast = {
  success: (title: string, text?: string, action?: ToastAction) => push("success", title, text, action),
  error: (title: string, text?: string, action?: ToastAction) => push("error", title, text, action),
  info: (title: string, text?: string, action?: ToastAction) => push("info", title, text, action),
};

export function subscribe(listener: Listener) {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}

export async function copyText(text: string, what = "Link") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`, "Paste it anywhere to share this build.");
    return true;
  } catch {
    toast.error(`Couldn't copy the ${what.toLowerCase()}`, "Your browser blocked it. Copy the address from the address bar instead.");
    return false;
  }
}
