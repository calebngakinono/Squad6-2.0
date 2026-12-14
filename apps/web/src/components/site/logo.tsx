import Link from "next/link";

/** The app icon and the name, as on the homepage. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`group inline-flex min-h-11 items-center gap-2.5 text-[1.0625rem] font-medium tracking-[-0.01em] ${className}`}
      aria-label="Squad Six home"
    >
      {/* The app icon. A plain <img>: it is a 2 KB file, so next/image would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.webp" alt="" width={32} height={32} className="size-8 rounded-[8px] transition-transform duration-200 group-hover:-translate-y-px" />
      <span className="font-heading text-[1.25rem] font-bold">Squad Six</span>
    </Link>
  );
}
