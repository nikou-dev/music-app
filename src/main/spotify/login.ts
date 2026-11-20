import { shell } from "electron";
import { randomBytes, createHash } from "node:crypto";
import { createServer, type Server } from "node:http";

import { getSpotifyConfig } from "./config";

const SPOTIFY_SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
];

export interface SpotifyLoginResult {
  token: string;
  expiry: number;
  refreshToken: string;
}

export interface LoginResponse {
  result: SpotifyLoginResult;
  server: Server;
}

function generateCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

function generateCodeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export async function loginWithSpotify(): Promise<LoginResponse> {
  const { clientId, redirectUri, redirectUrl } = getSpotifyConfig();

  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: SPOTIFY_SCOPES.join(" "),
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: codeChallenge,
    state,
  });

  const authUrl = `https://accounts.spotify.com/authorize?${params}`;

  return new Promise((resolve, reject) => {
    let settled = false;

    const server = createServer(async (req, res) => {
      const callbackUrl = new URL(req.url ?? "/", redirectUrl);

      if (callbackUrl.pathname !== "/callback") {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const finish = (error?: Error, result?: SpotifyLoginResult) => {
        if (settled) return;

        settled = true;
        clearTimeout(timeout);

        if (error) {
          server.close();
          reject(error);
        } else if (result) {
          resolve({ result, server });
        } else {
          server.close();
          reject(new Error("Spotify login returned no result."));
        }
      };

      const returnedState = callbackUrl.searchParams.get("state");

      if (returnedState !== state) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Spotify login failed: invalid state.</h2>");
        finish(new Error("Spotify OAuth state mismatch."));
        return;
      }

      const authorizationError = callbackUrl.searchParams.get("error");

      if (authorizationError) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Spotify authorization was denied.</h2>");
        finish(
          new Error(`Spotify authorization failed: ${authorizationError}`),
        );
        return;
      }

      const code = callbackUrl.searchParams.get("code");

      if (!code) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Spotify login failed: authorization code missing.</h2>");
        finish(new Error("Spotify authorization code missing."));
        return;
      }

      try {
        const tokenResponse = await fetch(
          "https://accounts.spotify.com/api/token",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              client_id: clientId,
              grant_type: "authorization_code",
              code,
              redirect_uri: redirectUri,
              code_verifier: codeVerifier,
            }),
          },
        );

        const tokenData = (await tokenResponse.json()) as {
          access_token?: string;
          refresh_token?: string;
          expires_in?: number;
          error?: string;
          error_description?: string;
        };

        console.log("Spotify authentication successful.", tokenData);

        if (
          !tokenResponse.ok ||
          !tokenData.access_token ||
          !tokenData.refresh_token
        ) {
          throw new Error(
            tokenData.error_description ??
              tokenData.error ??
              "Failed to exchange Spotify authorization code.",
          );
        }

        const result: SpotifyLoginResult = {
          token: tokenData.access_token,
          expiry: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
          refreshToken: tokenData.refresh_token,
        };

        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Spotify Connected</title>
              <style>
                body {
                  background: #121212;
                  color: white;
                  font-family: Arial, sans-serif;
                  display: grid;
                  place-content: center;
                  text-align: center;
                  height: 100vh;
                  margin: 0;
                }

                h2 { color: #1ed760; }

                p {
                  color: rgba(255, 255, 255, 0.5);
                  font-size: 14px;
                }
              </style>
            </head>
            <body>
              <h2>Spotify connected successfully!</h2>
              <p id="autoClose">Automatically closing in 3 seconds...</p>

              <script>
                const autoCloseE = document.getElementById("autoClose");

                let count = 3;

                const interval = setInterval(() => {
                  count--;

                  if (count <= 0) {
                    clearInterval(interval);
                    autoCloseE.textContent = "Closing...";
                    window.close();
                    return;
                  }

                  autoCloseE.textContent =
                    \`Automatically closing in \${count} seconds...\`;
                }, 1000);
              </script>
            </body>
          </html>
        `);

        finish(undefined, result);
      } catch (error) {
        res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Spotify login failed. Check the application.</h2>");

        finish(
          error instanceof Error
            ? error
            : new Error("Unknown Spotify authentication error."),
        );
      }
    });

    const timeout = setTimeout(() => {
      if (server.listening) {
        server.close();
      }

      if (!settled) {
        settled = true;
        reject(new Error("Spotify login timed out."));
      }
    }, 180_000);

    server.once("error", (error) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(error);
      }
    });

    server.listen(Number(redirectUrl.port), redirectUrl.hostname, async () => {
      try {
        await shell.openExternal(authUrl);
      } catch (error) {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          server.close();

          reject(
            error instanceof Error
              ? error
              : new Error("Could not open Spotify authorization page."),
          );
        }
      }
    });
  });
}
