interface FormErrorProps {
  children?: string;
  'data-testid': string;
}

/** A problem that does not belong to one field. Screen readers announce it when it appears. */
export function FormError({ children, ...rest }: FormErrorProps) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-control border-2 border-serial px-4 py-3 font-semibold text-serial"
      {...rest}
    >
      {children}
    </p>
  );
}
