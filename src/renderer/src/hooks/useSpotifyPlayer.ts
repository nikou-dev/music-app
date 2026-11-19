import { useCallback, useEffect, useRef, useState } from "react";

type PlayerStatus = "initializing" | "ready" | "not_ready" | "error";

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

  const [volume, setVolumeState] = useState(() => {
    const saved = localStorage.getItem("playback-volume");
    const value = saved === null ? 0.5 : Number(saved);

    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5;
  });

  useEffect(() => {
    localStorage.setItem("playback-volume", volume.toString());
  }, [volume]);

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

    async function initialize() {
      try {
        await loadSpotifySDK();

        if (cancelled) return;

        const player = new window.Spotify.Player({
          name: "My Music App",
          volume: 0.5,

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

        player.addListener("ready", ({ device_id }) => {
          if (cancelled) return;

          deviceIdRef.current = device_id;
          setDeviceId(device_id);
          setStatus("ready");

          console.log("Spotify player ready:", device_id);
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
      deviceIdRef.current = null;
      playerRef.current?.disconnect();
      playerRef.current = null;
    };
  }, []);

  const playTrack = useCallback(async (trackId: string) => {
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
  }, []);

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

  const setVolume = async (value: number) => {
    const nextVolume = Math.max(0, Math.min(1, value));

    if (!playerRef.current) return;

    await playerRef.current.setVolume(nextVolume);
    setVolumeState(nextVolume);
  };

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
  };
}
