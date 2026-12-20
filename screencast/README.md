# Screen Cast for Lampa (experimental v0.1.0)

LAN game/screen mirror for Samsung Tizen, not a remote-control or cloud-gaming client.
Keyboard/controller remain connected to the gaming computer. WebRTC video/audio are encrypted
in transit, but local HTTP signaling is not encrypted. Use a trusted LAN only.

## PC / Mac (same procedure on both)

1. Install current OBS Studio from https://obsproject.com/download.
2. Download the current native MediaMTX binary for your OS/CPU from
   https://github.com/bluenviron/mediamtx/releases (Windows amd64 or macOS arm64/amd64).
3. Extract it. Replace its mediamtx.yml with the template in this folder.
   Set the second authInternalUsers entry's ips to the **actual television IPv4**
   (for example ["192.168.1.123/32"], not the PC IP).
   The initial template allows only loopback; it is intentionally inaccessible from the TV
   until configured. The publisher is restricted to loopback.
4. Start the server in the extracted directory:
   Windows PowerShell: ` .\mediamtx.exe mediamtx.yml `
   macOS Terminal: ` ./mediamtx mediamtx.yml ` (allow the verified binary in macOS
   security settings if prompted; do not disable Gatekeeper).
5. Allow inbound TCP 8889 (signaling) and UDP 8189 (media) from the television
   in your computer's firewall. For Windows use Private profile; restrict remote address
   to the TV IPv4. Do not forward ports on the router. On Mac allow incoming
   connections for MediaMTX, preferably on a trusted LAN with host firewall filtering.
6. In OBS choose Settings -> Stream -> Service WHIP. Server:
   `http://127.0.0.1:8889/screen/whip`. No bearer token with this loopback-only config.
   Windows: add Game Capture, plus desktop/application audio.
   macOS: add macOS Screen Capture and enable audio (macOS 13+), grant screen/audio permission.
   Start with 1280x720 60fps, H.264 hardware encoder if available, no B frames if supported,
   4-6 Mbit/s, 1s keyframe if configurable. Try 1080p60 once stable.
   Choose H.264 rather than HEVC or AV1 for compatibility. WHIP uses compatible audio such as Opus.
7. Start Streaming. On the computer open http://127.0.0.1:8889/screen in Chrome
   to verify local playback before testing the television.
8. Find the computer LAN IPv4 (Windows: ipconfig; Mac: Network settings).
   Reserve addresses for your PCs and TV in DHCP to avoid typing them again.

## TV

Add the following separate plugin in Lampa settings and restart:
`https://gcore.jsdelivr.net/gh/Blecjeck/lampa_hudi@main/screencast.js`

Open Screen Cast -> Configure Windows or Configure MacBook and enter the computer's
LAN IPv4 only. It is remembered locally, not sent to GitHub. Select Windows/MacBook
to start. Back closes the connection; OK retries playback if autoplay is blocked.
The existing Zvazheni plugin is untouched.

## Diagnosis

- No WebRTC / addTransceiver: Tizen engine is too old for this MVP.
- HTTP 404: OBS not yet publishing to screen.
- HTTP 401/403: confirm TV address in the config.
- Connection error: check TCP 8889, local routing, mixed-content/CORS restrictions.
- ICE failure: check UDP 8189, Wi-Fi client isolation, firewall and correct LAN IP.
- No video: try 720p30 H.264, check hardware encoder and no B-frames.
- Test the MediaMTX web player on the TV browser if Lampa refuses the local HTTP
  request. On an HTTPS build of Lampa, HTTP signaling may be blocked; a trusted
  HTTPS MediaMTX endpoint would be needed (adjust plugin accordingly).
- Not intended for competitive gaming without actual latency measurement. For
  two-way input or significantly lower latency consider a native game-streaming client.

The code was syntax-checked and the Lampa menu/SDP exchange/back cleanup were tested
with mocked APIs; physical TV, OBS and actual network latency have not been tested.
