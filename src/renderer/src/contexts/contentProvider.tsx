import { createContext, useContext, useState, type ReactNode } from "react";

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
} from "@/utils/playlistHandler";

export type PageType =
  | "home"
  | "discover"
  | "artist"
  | "playlist"
  | "album"
  | "lyrics"
  | "settings";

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
}

const ContentContext = createContext<ContentContextType | null>(null);

interface ContentProviderProps {
  children: ReactNode;
}

export function ContentProvider({ children }: ContentProviderProps) {
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [openArtistId, setOpenArtistId] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState<PageType>("home");

  const [playlists, setPlaylists] = useState<StoredPlaylist[]>(() =>
    getPlaylists(),
  );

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

        setCurrentPage,
        currentPage,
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
