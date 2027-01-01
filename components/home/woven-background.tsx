import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/**
 * Decorative pattern. One element with a CSS background per theme, so the browser
 * downloads only the active theme's image (an <img> or <image> per theme loads both).
 */
export function WovenBackground({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 -z-10 h-[780px] sm:h-[840px] md:h-[920px] lg:h-[980px] overflow-hidden select-none",
        "[mask-image:linear-gradient(to_bottom,#000_0%,rgb(0_0_0/0.96)_70%,rgb(0_0_0/0.4)_88%,transparent_100%)]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full w-full bg-cover bg-top opacity-35 dark:opacity-30",
          "bg-[url('/images/woven-bg-light.webp')] dark:bg-[url('/images/woven-bg-dark.webp')]",
        )}
      />
    </div>
  );
}
