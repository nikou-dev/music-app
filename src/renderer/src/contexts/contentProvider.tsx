import { createContext, useContext, useState, type ReactNode } from "react";

interface ContentContextType {
  openPlaylistId: string | null;
  setOpenPlaylistId: (id: string | null) => void;

  openAlbumId: string | null;
  setOpenAlbumId: (id: string | null) => void;

  openArtistId: string | null;
  setOpenArtistId: (id: string | null) => void;
}

const ContentContext = createContext<ContentContextType | null>(null);

interface ContentProviderProps {
  children: ReactNode;
}

export function ContentProvider({ children }: ContentProviderProps) {
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [openArtistId, setOpenArtistId] = useState<string | null>(null);

  return (
    <ContentContext.Provider
      value={{
        openPlaylistId,
        setOpenPlaylistId,

        openAlbumId,
        setOpenAlbumId,

        openArtistId,
        setOpenArtistId,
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
