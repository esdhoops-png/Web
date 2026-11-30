import type { ReactNode } from "react";

// Stand-in for next/link in the GitHub Pages bundle, which has no router.
export default function Link({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href.replace(/^\//, "")} className={className}>
      {children}
    </a>
  );
}
