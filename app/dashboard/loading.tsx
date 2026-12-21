export default function DashboardLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-5 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-44 bg-slate-200 rounded-lg" />
          <div className="h-4 w-64 bg-slate-200/70 rounded-md" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
          <div className="h-10 w-40 bg-slate-200 rounded-xl" />
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* 3x2 KPI Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-28 bg-slate-200 rounded" />
              <div className="h-7 w-24 bg-slate-200 rounded-md" />
              <div className="h-3 w-36 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Chart Skeleton */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="h-6 w-48 bg-slate-200 rounded-md" />
          <div className="h-9 w-32 bg-slate-100 rounded-lg" />
        </div>
        <div className="h-60 bg-slate-50 rounded-xl border border-slate-100" />
      </div>

      {/* Bottom Tables Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs h-72" />
        <div className="xl:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs h-72" />
      </div>
    </div>
  );
}
