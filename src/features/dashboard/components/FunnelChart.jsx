import Card from "../../../components/ui/Card";

export default function FunnelChart({ stages = [] }) {
  const list = Array.isArray(stages) ? stages : [];
  const empty = list.length === 0 || list.every((s) => !s.count);

  return (
    <Card className="anim-fade-up h-full">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="font-bold">Admissions Funnel</h3>
        {!empty && (
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {list[0]?.count ?? 0} applications
          </span>
        )}
      </div>

      {empty ? (
        <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
          No application records available yet.
        </p>
      ) : (
        <div className="space-y-4">
          {list.map((s, i) => {
            const percent = Math.min(100, Math.max(0, Number(s.percent) || 0));
            return (
              <div key={s.name} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-sm font-medium text-stone-700 dark:text-stone-200">
                  {s.name}
                </span>
                <div className="relative h-10 flex-1 overflow-hidden rounded-xl bg-stone-100 dark:bg-white/[0.06]">
                  <div
                    className="anim-bar h-full rounded-xl bg-gradient-to-r from-brand to-amber-400"
                    style={{
                      width: `${percent}%`,
                      minWidth: s.count ? "2.5rem" : 0,
                      animationDelay: `${i * 120}ms`,
                    }}
                  />
                  <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-white drop-shadow-sm">
                    {percent}%
                  </span>
                  <span className="absolute inset-y-0 right-3 flex items-center text-sm font-bold text-stone-800 dark:text-white">
                    {s.count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}