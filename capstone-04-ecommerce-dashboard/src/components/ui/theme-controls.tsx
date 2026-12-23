"use client";

import * as React from "react";
import { Check, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export type ThemePreset = "default" | "tangerine" | "soft-pop" | "brutalist";

const PRESETS: Array<{ id: ThemePreset; label: string; swatch: string }> = [
  { id: "default", label: "Default", swatch: "bg-zinc-900 dark:bg-zinc-100" },
  { id: "tangerine", label: "Tangerine", swatch: "bg-[#ea6a2a]" },
  { id: "soft-pop", label: "Soft Pop", swatch: "bg-[#5a4de8]" },
  { id: "brutalist", label: "Brutalist", swatch: "bg-[#e52320]" },
];

export function ThemePresetPopover() {
  const [open, setOpen] = React.useState(false);
  const [preset, setPreset] = React.useState<ThemePreset>("default");
  const [dark, setDark] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const attr = document.documentElement.getAttribute("data-theme-preset") as ThemePreset | null;
    setPreset(attr ?? "default");
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    return () => window.removeEventListener("mousedown", onOutside);
  }, [open]);

  const applyPreset = (next: ThemePreset) => {
    setPreset(next);
    if (next === "default") {
      document.documentElement.removeAttribute("data-theme-preset");
    } else {
      document.documentElement.setAttribute("data-theme-preset", next);
    }
    try {
      localStorage.setItem("cartpulse-preset", next);
    } catch {
      // Ignore restricted storage
    }
  };

  const applyMode = (nextDark: boolean) => {
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("cartpulse-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore restricted storage
    }
  };

  return (
    <div ref={ref} className="relative">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen((o) => !o)}
        aria-label="Theme presets and layout settings"
        title="Theme presets"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </Button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
            Theme Preset
          </div>
          <div className="space-y-1">
            {PRESETS.map((p) => {
              const active = preset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors",
                    active
                      ? "bg-accent text-accent-foreground font-medium"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className={cn("h-3 w-3 rounded-full border border-border/60", p.swatch)} />
                    {p.label}
                  </span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>

          <div className="my-2.5 border-t border-border" />

          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
            Mode
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => applyMode(false)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors",
                !dark
                  ? "border-primary bg-primary text-primary-foreground font-medium"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => applyMode(true)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors",
                dark
                  ? "border-primary bg-primary text-primary-foreground font-medium"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
