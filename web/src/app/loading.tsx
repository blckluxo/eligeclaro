export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 animate-pulse">
      <div className="h-6 w-48 rounded-lg bg-[#E6E3DC]/70" />
      <div className="h-10 w-96 max-w-full rounded-xl bg-[#E6E3DC]/70" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="h-32 rounded-2xl bg-white border border-[#E6E3DC]" />
        <div className="h-32 rounded-2xl bg-white border border-[#E6E3DC]" />
        <div className="h-32 rounded-2xl bg-white border border-[#E6E3DC]" />
      </div>
      <div className="h-64 rounded-2xl bg-white border border-[#E6E3DC]" />
    </div>
  );
}
