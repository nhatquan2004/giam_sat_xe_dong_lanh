export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-400">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold md:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-white/50">{description}</p>
      </div>
      {action}
    </div>
  );
}
