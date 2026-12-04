interface BrandLogoProps {
  compact?: boolean
  theme?: 'dark' | 'light'
}

/**
 * INFRAMIND AI wordmark & badge placeholder.
 * Note: An uploaded binary logo file was not delivered with the prompt payload,
 * so a clean typographic badge is rendered without fabricating custom graphic artwork.
 */
export function BrandLogo({ compact = false, theme = 'dark' }: BrandLogoProps) {
  const isDark = theme === 'dark'

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tracking-tight ${
          isDark
            ? 'bg-[#0D9EAA] text-white ring-1 ring-white/20'
            : 'bg-[#123F68] text-white'
        }`}
      >
        IM
      </span>
      {!compact ? (
        <span className="min-w-0">
          <span
            className={`block truncate text-[length:var(--font-sm)] font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-[#183153]'
            }`}
          >
            INFRAMIND AI
          </span>
          <span
            className={`block truncate text-[length:var(--font-2xs)] font-medium ${
              isDark ? 'text-slate-300' : 'text-[#64748B]'
            }`}
          >
            Detect · Diagnose · Resolve
          </span>
        </span>
      ) : null}
    </span>
  )
}
