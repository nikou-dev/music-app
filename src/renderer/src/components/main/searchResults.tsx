import { SearchResult } from "./searchResult";

interface SearchResultsProps {
  results: SpotifyTrack[];
  onAdd?: (track: SpotifyTrack) => void;
  addedTrackIds?: string[];
}

export function SearchResults({
  results,
  onAdd,
  addedTrackIds = [],
}: SearchResultsProps) {
  if (results.length === 0) return null;

  return (
    <div className="absolute left-0 top-[calc(100%+8px)] z-[100] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black/40 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-2xl [app-region:no-drag]">
      <div className="max-h-[390px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
        <div className="flex flex-col">
          {results.map((track) => (
            <SearchResult
              key={track.id}
              track={track}
              added={addedTrackIds.includes(track.id)}
              onAdd={onAdd}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
