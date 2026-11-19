import { cn } from "@/lib/utils";

export function PlaybackSidebar() {
  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden",
        "border-l border-white/[0.1]",
        "bg-black/15",
        "text-[#e8dfe0]",
        "transition-[width,min-width,max-width,padding]",
        "w-[320px] min-w-[260px] max-w-[380px] p-4",
      )}
    ></aside>
  );
}
