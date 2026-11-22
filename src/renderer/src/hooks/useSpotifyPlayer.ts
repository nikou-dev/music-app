import { useCallback, useEffect, useRef, useState } from "react";

type PlayerStatus = "initializing" | "ready" | "not_ready" | "error";

interface SavedPlayback {
  trackId: string;
  position: number;
  wasPlaying: boolean;
}

interface UseSpotifyPlayerReturn {
  status: PlayerStatus;
  deviceId: string | null;
  isReady: boolean;
  playTrack: (trackId: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  togglePlay: () => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  volume: number;
  setVolume: (volume: number) => Promise<void>;
  state: SpotifyPlaybackState | null;
  refreshPlayback: () => Promise<void>;
}

const SDK_URL = "https://sdk.scdn.co/spotify-player.js";

let sdkPromise: Promise<void> | null = null;

function loadSpotifySDK(): Promise<void> {
  if (window.Spotify) {
    return Promise.resolve();
  }

  if (sdkPromise) {
    return sdkPromise;
  }

  sdkPromise = new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = () => {
      console.log("Spotify Web Playback SDK loaded.");
      resolve();
    };

    const script = document.createElement("script");

    script.src = SDK_URL;
    script.async = true;

    script.onload = () => {
      console.log("Spotify SDK script downloaded.");
    };

    script.onerror = (event) => {
      console.error("Spotify SDK script failed to load:", event);

      sdkPromise = null;
      reject(new Error(`Failed to load Spotify SDK from ${SDK_URL}`));
    };

    document.head.appendChild(script);
  });

  return sdkPromise;
}

export function useSpotifyPlayer(): UseSpotifyPlayerReturn {
  const playerRef = useRef<SpotifyPlayer | null>(null);
  const deviceIdRef = useRef<string | null>(null);

  const [status, setStatus] = useState<PlayerStatus>("initializing");
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [state, setState] = useState<SpotifyPlaybackState | null>(null);

  const restoredPlaybackRef = useRef(false);
  const restoringPlaybackRef = useRef(false);

  const [volume, setVolumeState] = useState(() => {
    const saved = localStorage.getItem("playback-volume");
    const value = saved === null ? 1 : Number(saved);

    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
  });

  useEffect(() => {
    localStorage.setItem("playback-volume", volume.toString());
  }, [volume]);

  useEffect(() => {
    if (!state || restoringPlaybackRef.current) return;

    const currentTrack = state.track_window.current_track;

    if (!currentTrack) return;

    const savedPlayback: SavedPlayback = {
      trackId: currentTrack.id,
      position: state.position,
      wasPlaying: !state.paused,
    };

    localStorage.setItem("playback-state", JSON.stringify(savedPlayback));
  }, [state]);

  useEffect(() => {
    if (status !== "ready") return;

    const player = playerRef.current;
    if (!player) return;

    let active = true;
    let updating = false;

    const updateState = async () => {
      if (updating) return;

      updating = true;

      try {
        const playbackState = await player.getCurrentState();

        if (active && playbackState) {
          setState(playbackState);
        }
      } catch (error) {
        console.error("Failed to update Spotify playback state:", error);
      } finally {
        updating = false;
      }
    };

    void updateState();

    const interval = window.setInterval(() => {
      void updateState();
    }, 500);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [status]);

  useEffect(() => {
    let cancelled = false;

    async function restorePlayback(
      player: SpotifyPlayer,
      force = false,
      restorePlayingState = false,
    ) {
      if (restoringPlaybackRef.current) return;
      if (restoredPlaybackRef.current && !force) return;

      restoredPlaybackRef.current = true;

      const stored = localStorage.getItem("playback-state");

      if (!stored) {
        return;
      }

      try {
        const savedPlayback: SavedPlayback = JSON.parse(stored);

        if (!savedPlayback.trackId) return;

        restoringPlaybackRef.current = true;

        await playTrack(savedPlayback.trackId, savedPlayback.position);

        // Wait for the SDK to recognize the restored track.
        let playbackState: SpotifyPlaybackState | null = null;

        for (let attempt = 0; attempt < 100; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 100));

          playbackState = await player.getCurrentState();

          if (
            playbackState?.track_window.current_track.id ===
            savedPlayback.trackId
          ) {
            break;
          }

          playbackState = null;
        }

        if (!playbackState) {
          throw new Error("Spotify SDK did not recognize the restored track.");
        }

        // Ensure the restored track is paused.
        if (!restorePlayingState || !savedPlayback.wasPlaying) {
          for (let attempt = 0; attempt < 3; attempt++) {
            await player.pause();

            await new Promise((resolve) => setTimeout(resolve, 200));

            playbackState = await player.getCurrentState();

            if (playbackState?.paused) break;
          }
        }

        if (playbackState) {
          setState(playbackState);
        }

        setState(playbackState);
      } catch (error) {
        console.error("Failed to restore playback:", error);
      } finally {
        restoringPlaybackRef.current = false;
      }
    }

    const removeRefreshListener = window.electronAPI.playback.onRefresh(() => {
      const currentPlayer = playerRef.current;
      if (!currentPlayer) return;

      void restorePlayback(currentPlayer, true, true);
    });

    async function initialize() {
      try {
        await loadSpotifySDK();

        if (cancelled) return;

        const player = new window.Spotify.Player({
          name: "My Music App",
          volume: 0,

          getOAuthToken: async (callback) => {
            try {
              const token = await window.electronAPI.spotify.getAccessToken();

              if (!token) {
                throw new Error("Spotify access token is unavailable.");
              }

              callback(token);
            } catch (error) {
              console.error("Failed to get Spotify token:", error);
            }
          },
        });

        playerRef.current = player as any;

        player.addListener("ready", async ({ device_id }) => {
          if (cancelled) return;

          deviceIdRef.current = device_id;
          setDeviceId(device_id);
          setStatus("ready");

          const isLyricsWindow =
            new URLSearchParams(window.location.search).get("window") ===
            "lyrics";

          if (isLyricsWindow) {
            // PiP initialization: preserve the previous playback state.
            await restorePlayback(player, true, true);
          } else {
            // Main app initialization: restore paused.
            await restorePlayback(player, false, false);
          }

          setVolume(volume);
        });

        player.addListener("not_ready", ({ device_id }) => {
          if (deviceIdRef.current === device_id) {
            deviceIdRef.current = null;
            setDeviceId(null);
          }

          setStatus("not_ready");
        });

        player.addListener("player_state_changed", (playbackState) => {
          setState(playbackState as any);
        });

        const errorEvents = [
          "initialization_error",
          "authentication_error",
          "account_error",
          "playback_error",
        ] as const;

        for (const event of errorEvents) {
          player.addListener(event, ({ message }) => {
            console.error(`Spotify ${event}:`, message);
            setStatus("error");
          });
        }

        const connected = await player.connect();

        if (!connected) {
          throw new Error("Spotify player failed to connect.");
        }
      } catch (error) {
        console.error("Spotify player initialization failed:", error);

        if (!cancelled) {
          setStatus("error");
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
      removeRefreshListener();

      deviceIdRef.current = null;
      playerRef.current?.disconnect();
      playerRef.current = null;
    };
  }, []);

  const playTrack = useCallback(
    async (trackId: string, positionMs?: number) => {
      const isLyricsWindow =
        new URLSearchParams(window.location.search).get("window") === "lyrics";

      if (!isLyricsWindow) {
        await window.electronAPI.lyrics.closeLyricsWindow();
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      const currentDeviceId = deviceIdRef.current;

      if (!currentDeviceId) {
        throw new Error("Spotify player is not ready yet.");
      }

      const token = await window.electronAPI.spotify.getAccessToken();

      if (!token) {
        throw new Error("Spotify access token is unavailable.");
      }

      const response = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(currentDeviceId)}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            uris: [`spotify:track:${trackId}`],
            ...(positionMs !== undefined && {
              position_ms: positionMs,
            }),
          }),
        },
      );

      if (!response.ok) {
        const error = await response.json().catch(() => null);

        throw new Error(
          error?.error?.message ??
            `Spotify playback failed (${response.status}).`,
        );
      }
    },
    [],
  );

  const pause = useCallback(async () => {
    await playerRef.current?.pause();
  }, []);

  const resume = useCallback(async () => {
    await playerRef.current?.resume();
  }, []);

  const togglePlay = useCallback(async () => {
    await playerRef.current?.togglePlay();
  }, []);

  const nextTrack = useCallback(async () => {
    await playerRef.current?.nextTrack();
  }, []);

  const previousTrack = useCallback(async () => {
    await playerRef.current?.previousTrack();
  }, []);

  const seek = useCallback(async (positionMs: number) => {
    await playerRef.current?.seek(positionMs);
  }, []);

  const setVolume = useCallback(async (value: number) => {
    const nextVolume = Math.max(0, Math.min(1, value));

    setVolumeState(nextVolume);

    if (!playerRef.current) return;

    await playerRef.current.setVolume(nextVolume);
  }, []);

  const refreshPlayback = useCallback(async () => {
    console.log("refresh playback (hook)");

    const player = playerRef.current;

    if (!player || status !== "ready") return;

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const playbackState = await player.getCurrentState();

        if (playbackState) {
          setState(playbackState);
          return;
        }
      } catch (error) {
        console.error("Failed to refresh Spotify playback:", error);
      }

      await new Promise((resolve) => setTimeout(resolve, 300));
    }

    console.warn("Spotify playback state could not be refreshed.");
  }, [status]);

  return {
    status,
    deviceId,
    isReady: status === "ready",
    playTrack,
    pause,
    resume,
    togglePlay,
    nextTrack,
    previousTrack,
    seek,
    volume,
    setVolume,
    state,
    refreshPlayback,
  };
}
