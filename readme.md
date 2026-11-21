# MusicApp

A desktop music player built with Electron, React, and TypeScript. Integrates Spotify playback with synchronized lyrics from SpicyLyrics.

## Requirements

- Node.js
- pnpm
- Python
- Spotify Premium account
- Castlabs EVS account for production Widevine VMP signing

## Installation

Clone the repository and install dependencies:

```bash
pnpm install
```

## Environment setup

Create a `.env` file in the project root.

### Spotify

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Create a new application.
3. Copy the Client ID.
4. Add the following redirect URI to your application:

```text
http://127.0.0.1:8888/callback
```

5. Spotify Premium is required for Spotify Web Playback SDK playback.

### SpicyLyrics

1. Create an account at [developers.spicylyrics.org](https://developers.spicylyrics.org/sign-in).
2. Obtain your API key.

### Environment variables

```env
SPOTIFY_CLIENT_ID=
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback

SPICY_LYRICS_KEY=
```

Fill in the values before running the application.

## Castlabs Electron and Widevine DRM

MusicApp uses [Castlabs Electron](https://github.com/castlabs/electron-releases) with Widevine DRM support for protected media playback. (required)

### EVS account setup

Castlabs EVS provides production VMP signing for application builds. An account is required for automatic signing.

1. Install the EVS client:

```powershell
py -m pip install --upgrade castlabs-evs
```

2. Start account registration:

```powershell
py -m castlabs_evs.account signup
```

3. Follow the prompts and provide:

   - Email address
   - First name
   - Last name
   - Organization
   - Account name
   - Password

4. Check your email for the confirmation code and enter it when prompted.

Once registration is complete, the EVS client is ready to use.

### Automatic signing

VMP signing is integrated into the Electron build/dev scripts. No manual signing steps are required.

Build the Windows installer normally:

```bash
npm run build:win
```

The application is automatically signed during the build process.

## Running the application

Start the development environment:

```bash
npm run dev
```

## Building

Build the Windows installer:

```bash
npm run build:win
```

Other build commands:

```bash
npm run build:unpack
npm run build:mac
npm run build:linux
```

## Tech stack

- Electron
- React
- TypeScript
- Vite
- Tailwind CSS
- Spotify Web API
- Spotify Web Playback SDK
- SpicyLyrics API
- Castlabs Electron
- Widevine DRM
- Castlabs EVS
