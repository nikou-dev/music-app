import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Track } from "@/contexts/playbackContext";

import {
  getPlaylists,
  createPlaylist as storageCreatePlaylist,
  deletePlaylist as storageDeletePlaylist,
  renamePlaylist as storageRenamePlaylist,
  updatePlaylistDetails as storageUpdatePlaylistDetails,
  addTrackToPlaylist as storageAddTrackToPlaylist,
  removeTrackFromPlaylist as storageRemoveTrackFromPlaylist,
  type StoredPlaylist,
  type PlaylistDetails,
  saveSpotifyPlaylist as storageSaveSpotifyPlaylist,
} from "@/utils/playlistHandler";

export type PageType =
  | "home"
  | "fullscreen"
  | "discover"
  | "artist"
  | "playlist"
  | "album"
  | "lyrics"
  | "settings";

const OPEN_PLAYLIST_STORAGE_KEY = "openPlaylistId";

export interface SavedAlbum {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  cover: string;
  releaseDate: string;
  tracks: Track[];
}

const SAVED_ALBUMS_STORAGE_KEY = "savedAlbums";

export type RecentItemType = "song" | "playlist" | "album" | "artist";

export interface RecentItem {
  id: string;
  title: string;
  image: string;
  type: RecentItemType;
}

const RECENTLY_PLAYED_STORAGE_KEY = "recentlyPlayed";
const MAX_RECENT_ITEMS = 20;

interface ContentContextType {
  openPlaylistId: string | null;
  setOpenPlaylistId: (id: string | null) => void;

  openAlbumId: string | null;
  setOpenAlbumId: (id: string | null) => void;

  openArtistId: string | null;
  setOpenArtistId: (id: string | null) => void;

  playlists: StoredPlaylist[];

  setCurrentPage: (page: PageType) => void;
  currentPage: PageType;

  createPlaylist: (name: string) => boolean;
  deletePlaylist: (id?: string | null) => boolean;
  renamePlaylist: (id: string, newName: string) => boolean;
  updatePlaylistDetails: (id: string, details: PlaylistDetails) => boolean;
  addTrackToPlaylist: (id: string, track: Track) => boolean;
  removeTrackFromPlaylist: (id: string, trackId: string) => boolean;

  saveSpotifyPlaylist: (playlist: Omit<StoredPlaylist, "id">) => boolean;

  savedAlbums: SavedAlbum[];
  toggleSavedAlbum: (album: SavedAlbum) => boolean;

  recentlyPlayed: RecentItem[];
  addRecentlyPlayed: (item: RecentItem) => void;
}

const ContentContext = createContext<ContentContextType | null>(null);

interface ContentProviderProps {
  children: ReactNode;
}

export function ContentProvider({ children }: ContentProviderProps) {
  const [openPlaylistId, setOpenPlaylistIdState] = useState<string | null>(() =>
    localStorage.getItem(OPEN_PLAYLIST_STORAGE_KEY),
  );

  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentItem[]>(() => {
    try {
      const stored = localStorage.getItem(RECENTLY_PLAYED_STORAGE_KEY);
      return stored ? JSON.parse(stored).slice(0, MAX_RECENT_ITEMS) : [];
    } catch {
      return [];
    }
  });

  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [openArtistId, setOpenArtistId] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState<PageType>(() =>
    openPlaylistId ? "playlist" : "home",
  );

  const [savedAlbums, setSavedAlbums] = useState<SavedAlbum[]>(() => {
    try {
      const stored = localStorage.getItem(SAVED_ALBUMS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [playlists, setPlaylists] = useState<StoredPlaylist[]>(() =>
    getPlaylists(),
  );

  const addRecentlyPlayed = (item: RecentItem) => {
    setRecentlyPlayed((current) => {
      const updated = [
        item,
        ...current.filter(
          (recent) => recent.id !== item.id || recent.type !== item.type,
        ),
      ].slice(0, MAX_RECENT_ITEMS);

      localStorage.setItem(
        RECENTLY_PLAYED_STORAGE_KEY,
        JSON.stringify(updated),
      );

      return updated;
    });
  };

  const toggleSavedAlbum = (album: SavedAlbum): boolean => {
    const isSaved = savedAlbums.some((item) => item.id === album.id);

    const updatedAlbums = isSaved
      ? savedAlbums.filter((item) => item.id !== album.id)
      : [...savedAlbums, album];

    setSavedAlbums(updatedAlbums);
    localStorage.setItem(
      SAVED_ALBUMS_STORAGE_KEY,
      JSON.stringify(updatedAlbums),
    );

    return !isSaved;
  };

  const setOpenPlaylistId = (id: string | null) => {
    setOpenPlaylistIdState(id);

    if (id) {
      localStorage.setItem(OPEN_PLAYLIST_STORAGE_KEY, id);
    } else {
      localStorage.removeItem(OPEN_PLAYLIST_STORAGE_KEY);
    }
  };

  const saveSpotifyPlaylist = (
    playlist: Omit<StoredPlaylist, "id">,
  ): boolean => {
    const updatedPlaylists = storageSaveSpotifyPlaylist(playlist);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  const createPlaylist = (name: string): boolean => {
    const updatedPlaylists = storageCreatePlaylist(name);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  const deletePlaylist = (id?: string | null): boolean => {
    if (!id) return false;

    const updatedPlaylists = storageDeletePlaylist(id);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);

    if (openPlaylistId === id) {
      setOpenPlaylistId(null);
    }

    return true;
  };

  const renamePlaylist = (id: string, newName: string): boolean => {
    const updatedPlaylists = storageRenamePlaylist(id, newName);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  const updatePlaylistDetails = (
    id: string,
    details: PlaylistDetails,
  ): boolean => {
    const updatedPlaylists = storageUpdatePlaylistDetails(id, details);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  const addTrackToPlaylist = (id: string, track: Track): boolean => {
    const updatedPlaylists = storageAddTrackToPlaylist(id, track);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  const removeTrackFromPlaylist = (id: string, trackId: string): boolean => {
    const updatedPlaylists = storageRemoveTrackFromPlaylist(id, trackId);

    if (!updatedPlaylists) return false;

    setPlaylists(updatedPlaylists);
    return true;
  };

  return (
    <ContentContext.Provider
      value={{
        openPlaylistId,
        setOpenPlaylistId,

        openAlbumId,
        setOpenAlbumId,

        openArtistId,
        setOpenArtistId,

        playlists,

        createPlaylist,
        deletePlaylist,
        renamePlaylist,
        updatePlaylistDetails,
        addTrackToPlaylist,
        removeTrackFromPlaylist,

        saveSpotifyPlaylist,

        savedAlbums,
        toggleSavedAlbum,

        setCurrentPage,
        currentPage,

        recentlyPlayed,
        addRecentlyPlayed,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const context = useContext(ContentContext);

  if (!context) {
    throw new Error("useContent must be used within a ContentProvider");
  }

  return context;
}
