export default function ParentLoading() {
  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5 animate-pulse">
      {/* Header */}
      <div className="space-y-2">
        <div className="h-7 bg-gray-200 rounded w-52" />
        <div className="h-4 bg-gray-100 rounded w-64" />
      </div>

      {/* Child selector */}
      <div className="flex gap-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-10 bg-gray-200 rounded-lg w-28" />
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-24" />
            <div className="h-8 bg-gray-200 rounded w-16" />
          </div>
        ))}
      </div>

      {/* Course list */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="h-5 bg-gray-200 rounded w-36" />
        </div>
        <div className="divide-y divide-gray-50">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 bg-gray-200 rounded-lg shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 bg-gray-200 rounded w-44" />
                <div className="h-3 bg-gray-100 rounded w-28" />
              </div>
              <div className="h-6 bg-gray-200 rounded-full w-10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
