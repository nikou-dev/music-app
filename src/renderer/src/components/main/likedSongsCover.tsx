import { cn } from "@/lib/utils";
import { Heart } from "lucide-react";

interface LikedSongsCoverType {
  className?: string;
}

export default function LikedSongsCover({ className }: LikedSongsCoverType) {
  return (
    <div
      className={cn(
        "flex aspect-square h-full w-auto shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-500 to-sky-300",
        className,
      )}
    >
      <Heart className="size-[40%] fill-white text-white" />
    </div>
  );
}
