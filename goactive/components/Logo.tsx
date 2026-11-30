type Props = { className?: string; disc?: boolean; title?: string };

/** GoActive symbol, redrawn as vector from the original logo. `disc` adds the blue circle. */
export default function Logo({ className, disc = true, title }: Props) {
  return (
    <svg viewBox="0 0 900 900" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      {disc ? <circle cx="450" cy="450" r="450" fill="#287FC2" /> : null}
      <g fill={disc ? "#fff" : "currentColor"}>
        <circle className="logo-head" cx="450" cy="308" r="80" />
        <path className="logo-l" d="M185 420h255v248h-88V566l-65 66-62-54 71-73H185z" />
        <path className="logo-r" d="M715 420H460v248h88V566l65 66 62-54-71-73h111z" />
      </g>
    </svg>
  );
}
