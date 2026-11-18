import { cn } from "@/lib/utils";

export function PlaybackSidebar() {
  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden",
        "border border-white/[0.06]",
        "bg-black/30 backdrop-blur-xl",
        "text-[#e8dfe0]",
        "transition-[width,min-width,max-width,padding]",
        "w-[320px] min-w-[260px] max-w-[380px] p-4",
      )}
    ></aside>
  );
}
