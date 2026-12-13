/** The name printed on a ticket. */
export function Logo() {
  return (
    <span className="ticket-notches flex items-center rounded-sm bg-marigold font-poster text-2xl leading-none font-extrabold text-ink [--notch:0.3rem] [--stub:1.5rem]">
      <span className="py-2 pr-2 pl-3">Tearline</span>
      <span className="h-5 w-6 border-l-2 border-dashed border-ink/50" />
    </span>
  );
}
