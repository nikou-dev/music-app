import { useEffect, useRef, useState } from "react";

import { ImagePlus, MoreHorizontal, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useContent } from "@/contexts/contentProvider";
import { PlaylistCover } from "./playlistCover";

interface EditPlaylistDetailsProps {
  playlistId: string;
  edit: boolean;
  setEdit: (edit: boolean) => void;
}

export function EditPlaylistDetails({
  playlistId,
  edit: open,
  setEdit: onOpenChange,
}: EditPlaylistDetailsProps) {
  const { playlists, updatePlaylistDetails } = useContent();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const playlist = playlists.find((item) => item.id === playlistId);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");

  useEffect(() => {
    if (!playlist || !open) return;

    setName(playlist.name);
    setDescription(playlist.description ?? "");
    setIcon(playlist.icon ?? "");
  }, [playlist, open]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setIcon(reader.result);
      }
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleSave = () => {
    if (!playlist || !name.trim()) return;

    const success = updatePlaylistDetails(playlistId, {
      name: name.trim(),
      description: description.trim(),
      icon,
    });

    if (success) {
      onOpenChange(false);
    }
  };

  const handleRemoveImage = () => {
    setIcon("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (!playlist) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[540px] gap-5 !rounded-2xl border-white/10 bg-black/20 p-6 text-white backdrop-blur-xl [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Edit details</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative size-full shrink-0 sm:size-[180px]">
            <Button
              type="button"
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
              className="group relative aspect-square h-auto w-full overflow-hidden rounded-xl bg-white/10 p-0 hover:bg-[#252c2d]"
              aria-label="Change playlist cover"
            >
              {icon ? (
                <img
                  src={icon}
                  alt="Playlist cover"
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <PlaylistCover
                    playlistId={playlistId}
                    tracks={playlist.tracks}
                    noIcon={true}
                  />
                </div>
              )}

              <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="flex flex-col items-center gap-2 text-white">
                  <ImagePlus size={20} />
                  <span className="text-sm font-semibold">Choose image</span>
                </div>
              </div>
            </Button>

            {icon && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute right-2 top-2 z-10 size-8 rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80"
                    aria-label="Cover options"
                  >
                    <MoreHorizontal className="size-5" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="border-white/10 bg-[#1b2223] text-white rounded-xl"
                >
                  <DropdownMenuItem
                    onSelect={handleRemoveImage}
                    className="cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-400 rounded-xl"
                  >
                    <Trash2 className="mr-2 size-4" />
                    Remove image
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Playlist name"
              maxLength={100}
              className="h-11 rounded-xl border-0 bg-white/10 text-white placeholder:text-white/40 focus-visible:ring-1 focus-visible:ring-white/30"
            />

            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add an optional description"
              maxLength={300}
              className="min-h-[124px] resize-none rounded-xl border-0 bg-white/10 text-white placeholder:text-white/40 focus-visible:ring-1 focus-visible:ring-white/30"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-12 min-w-[104px] rounded-xl border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            disabled={!name.trim()}
            className="h-12 min-w-[104px] rounded-xl bg-[#80d1e2] text-black hover:bg-[#9bdeeb]"
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
