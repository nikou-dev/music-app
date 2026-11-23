import type { Server } from "node:http";

class SpotifySessionService {
  private token: string | null = null;
  private expiry = 0;
  private server: Server | null = null;

  get accessToken() {
    return this.token;
  }

  get expiresAt() {
    return this.expiry;
  }

  isValid() {
    return !!this.token && Date.now() < this.expiry;
  }

  setSession(session: { token: string; expiry: number }) {
    this.token = session.token;
    this.expiry = session.expiry;
  }

  setServer(server: Server) {
    this.server = server;
  }

  getAccessToken() {
    if (!this.isValid()) {
      this.token = null;
      this.expiry = 0;
      return null;
    }

    return this.token;
  }

  closeServer() {
    if (!this.server?.listening) return;

    this.server.closeAllConnections();
    this.server.close();
    this.server = null;
  }

  clear() {
    this.token = null;
    this.expiry = 0;
  }
}

export const spotifySession = new SpotifySessionService();
