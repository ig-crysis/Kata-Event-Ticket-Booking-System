import { type ReactNode, useEffect } from 'react';

interface PageProps {
  title: string;
  children: ReactNode;
  'data-testid': string;
}

/** The heading, browser title and margins that all pages share. */
export function Page({ title, children, ...rest }: PageProps) {
  useEffect(() => {
    document.title = `${title} | Tearline`;
  }, [title]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12" {...rest}>
      <h1 className="mb-6 text-5xl leading-none sm:mb-8 sm:text-6xl">{title}</h1>
      {children}
    </div>
  );
}
