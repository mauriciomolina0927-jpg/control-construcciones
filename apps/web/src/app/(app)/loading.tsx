/** Skeleton while a screen loads. It appears after 180 ms so quick loads do not flash. */
export default function Loading() {
  const block = "skeleton rounded-[22px] bg-foreground/[0.06]";
  return (
    <div aria-busy="true" aria-label="Cargando" className="space-y-3">
      <div className="skeleton h-4 w-40 rounded-full bg-foreground/[0.06]" />
      <div className="skeleton h-8 w-56 rounded-full bg-foreground/[0.06]" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className={`${block} h-60`} />
          <div className="grid grid-cols-2 gap-3">
            <div className={`${block} h-32`} />
            <div className={`${block} h-32`} />
          </div>
        </div>
        <div className="space-y-3">
          <div className={`${block} h-48`} />
          <div className={`${block} h-40`} />
        </div>
      </div>
    </div>
  );
}
