"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const THEME_SWITCH_DURATION_MS = 700;

type ViewTransition = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition: (callback: () => void) => ViewTransition;
};

function applyThemeClass(theme: "light" | "dark") {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function getStartViewTransition() {
  if (!("startViewTransition" in document)) return null;
  return (document as DocumentWithViewTransition).startViewTransition.bind(
    document
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const switchingRef = useRef(false);

  useEffect(() => setMounted(true), []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  const toggleTheme = async () => {
    if (!mounted || switchingRef.current) return;

    const nextTheme = isDark ? "light" : "dark";
    const button = buttonRef.current;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const startViewTransition = getStartViewTransition();

    if (!button || !startViewTransition || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    switchingRef.current = true;

    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    try {
      const transition = startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
        });
        applyThemeClass(nextTheme);
      });

      await transition.ready;

      const animation = document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: THEME_SWITCH_DURATION_MS,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await Promise.all([transition.finished, animation.finished]);
    } catch {
      setTheme(nextTheme);
      applyThemeClass(nextTheme);
    } finally {
      switchingRef.current = false;
    }
  };

  return (
    <Button
      ref={buttonRef}
      variant="ghost"
      size="icon"
      className={cn("h-9 w-9 text-muted-foreground hover:text-foreground", className)}
      onClick={() => {
        void toggleTheme();
      }}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      disabled={!mounted}
      suppressHydrationWarning
    >
      {isDark ? (
        <Sun className="h-4 w-4 transition-transform duration-200 hover:rotate-12" />
      ) : (
        <Moon className="h-4 w-4 transition-transform duration-200 hover:-rotate-12" />
      )}
    </Button>
  );
}
