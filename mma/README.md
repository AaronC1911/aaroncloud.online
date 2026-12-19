# Breakfall

Launch [Breakfall](../mma.html) through GitHub Pages or any static HTTP server serving the root of this repository. Use a current WebGL-enabled browser. In Node.js 22.12 or later, run `node mma/test.mjs` from the root for the combat and CPU simulation checks.

The browser simulation, 3D rigs and camera system run locally. The fight presentation adapts the site owner's two screenshots and eight recordings. There is no Roblox account integration or paid content.

## Playing a bout

- **Fight Now** shows a matchup, arena flyover, division and weigh-in. Space skips an offline introduction or confirms a legal build in Fight Prep. Use A and D to adjust a slider, T for a valid build and R to reset. You can disable the 45-second prep timer under Settings → Interface. The middleweight range comes from the reference material. Other division limits are browser tuning values.
- Standard matches have three five-minute rounds at 2.5× clock speed and 15-second breaks. Damage persists between rounds. Judges score damage, takedowns and knockdowns if time expires. Sparring is a single three-minute practice round. Teams fight simultaneously with CPU partners. Eliminate all opponents to win early.
- **Controls** shows the nine keyboard and mouse categories from the settings recording. Highlight a category to read its bindings. Click a binding and press another listed key or mouse button to swap. Reset Keys restores the defaults. The separate Browser section covers pause, skip, middle-click feint, the extra camera button and the timed leg check. Browser input interprets holds at 185 ms and double taps within 255 ms. The exact Roblox input windows, hidden values and physics are unknown.
- WASD follows the camera. Double-tap movement to slip. X lowers or raises the fighting stance. Use P for first person and H for the controls. The wheel switches targets. Tap R in teams. In singles, J cycles the three browser signature strikes and R spends a full signature bar.
- Click left or right to jab or cross. Tap Q/E for hooks, hold for overhands or double-tap for elbows. Z/C throw uppercuts. Shift targets the body. Tap F/V for round kicks, hold for teeps, add Shift to go high or Ctrl/R to go low. Double-tapping a kick also goes low.
- Space protects the head. Shift + Space protects the body. Time the low guard against a kick or shot to check, catch or sprawl. F/V sweeps a caught kick. Holding block alone recovers stamina at 94% of the usual stationary rate. Impact wears down each arm separately. Head, torso and leg damage affect recovery, mobility and vulnerability.
- Tap G for clinch or double-tap for a collar tie. Use Shift with W, A, S or D for transitions. Shift + G shoots. Keep G down and release Shift to lift, then release G to slam or press Shift again to set down. From the top hold W, then Q/E to punch. R attacks the arm. From below hold S to push, Shift + S to escape and G to rise. The classic touch pad is a smaller contextual set of moves.
- The final exchange replays automatically from buffered simulation states. Space skips the replay and winner announcement. Use Q/E for per-round statistics, 1–3 for celebrations, R for a CPU rematch, F for the next matchup and Enter to return home.
- Sparring and online play award no XP. Ranked and Career use local progression. Career requires three wins in each of two divisions. Three fighter presets, settings and the last 50 results are stored in the browser.
- The simulation runs at fixed 60 Hz with momentum, inverse kinematics, paired grappling poses and a joint-constrained ragdoll. Low uses a painted audience, reduced resolution and simpler lighting. Higher presets add 3D spectators, effects and on High and Ultra, shadow maps and WebGL 2 multisampling.
- The mono MP3 combines edited excerpts from the supplied recordings. Audio begins after a user gesture. Music, game effects and menu sounds have separate gain controls. Some crowd noise remains in individual samples. The game keeps running if audio decoding is unavailable.


## Optional online sparring

All CPU game code and assets are served by this site. An already loaded game can continue without a network connection. There is no offline installation or remote account.

Only choosing an online connection starts [PeerJS](https://peerjs.com/docs/). The game uses [shared PeerServer Cloud signaling](https://peerjs.com/server/cloud/) with no developer account, payment or separately hosted application server. One peer hosts the simulation. The guest sends inputs and receives snapshots. Neither peer is trusted for ranked results.

- **Private room** uses a random ten-character code. Share the link privately. Anyone with the code can try to join while the room is open.
- **Public search** uses one shared waiting ID. One host waits, a second fighter connects, and the host releases that ID for the next pair. It is a best-effort pairing mechanism. Simultaneous joins, ID collisions, abuse, a busy service or a quiet queue can prevent a match. It provides no global directory, skill matching or guaranteed capacity.
- WebRTC may reveal network addresses to peers. [Restrictive networks may require TURN](https://webrtc.org/getting-started/turn-server). The bundled client uses its default ICE services. Their availability and capacity are outside the site's control. No paid relay is provisioned. Failed searches offer CPU sparring. Loss of a connected peer switches the current bout to a CPU after disconnection or timeout.

[Firebase Spark](https://firebase.google.com/pricing) also offers limited no-cost database capacity. It would require a configured project and access rules. PeerJS keeps this small deployment independent of such a backend.

## Dependencies

Three.js 0.160.1 and PeerJS 1.5.5 are bundled under `lib/` with their MIT licenses. The bundled Barlow Condensed 800 Latin webfont is from @fontsource/barlow-condensed 5.2.6. The existing Barlow file comes from the racing assets. Both use the [SIL Open Font License](../racing/OFL.txt).
