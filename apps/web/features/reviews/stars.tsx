/** A rating drawn as stars, read out as "4.5 out of 5". */
export function Stars({ rating, label }: { rating: number; label: string }): React.JSX.Element {
  return (
    <p className="text-brand m-0 text-base tracking-[2px]" role="img" aria-label={label}>
      {'★'.repeat(Math.round(rating))}
      <span className="text-line">{'★'.repeat(5 - Math.round(rating))}</span>
    </p>
  );
}
