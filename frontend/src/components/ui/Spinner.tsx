/** Decorative: whatever shows it must also say that it is busy. */
export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`size-5 animate-spin rounded-full border-3 border-current border-r-transparent ${className}`}
    />
  );
}
