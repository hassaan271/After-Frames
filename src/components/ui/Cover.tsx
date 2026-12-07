import Image from "next/image";
import { cn } from "@/lib/utils";

/** Image that fills its (relative) parent. SVGs skip optimisation. */
export function Cover({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return <div aria-hidden className={cn("absolute inset-0 bg-surface-raised", className)} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.endsWith(".svg")}
      className={cn("object-cover", className)}
    />
  );
}
