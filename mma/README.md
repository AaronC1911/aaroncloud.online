# Technical MMA

Launch [Technical MMA](../mma.html) through GitHub Pages or any static HTTP server serving the root of this repository. Use a current WebGL-enabled browser. In Node.js 22.12 or later, run `node mma/test.mjs` from the root for combat, CPU, camera, armbar rendering, recovery and scorecard checks. Run `node mma/training.test.mjs` for all 52 coached steps with simulated inputs.

The browser simulation, 3D rigs and camera system run locally. The fight presentation adapts the site owner's two screenshots and thirteen recordings. The models, animations, level of detail and timing are browser interpretations of those references. There is no Roblox account integration or paid content.

## Training and fighter setup

- **How to Play** offers four striking lessons and six wrestling lessons. Pick a course with A or D, press Enter to continue, or pick any lesson. A CPU partner gives you a target and sets up the situation for each move. The coach checks your movement, contact, position or defense before advancing. Backspace retries a step. Esc pauses and lets you return to the lesson list. Completion is saved locally.
- **Customize Fighter** offers three local presets. Edit body proportions, facial features, hair, facial hair, eyes, skin, gear, tattoos, style, guard, taunts and celebrations. Q and E move between parts. Press T to randomize the visible controls, R to restore them, or Save to keep your changes. The save key from previous versions is retained. All choices are free.
- **Custom Fight** lets you pick the mode, CPU difficulty and style, one to five rounds, and rounds of one, two, three, five or ten minutes. Fill the corners with bots or invite one other player. Bare knuckle boxing limits strikes to punches. Stand and Bang disables grappling.

## Playing a bout

- **Fight Now** shows a matchup, arena flyover, division and weigh-in. Space skips an offline introduction or confirms a legal build in Fight Prep. Use A and D to adjust a slider, T for a valid build and R to reset. You can disable the 45-second prep timer under Settings → Interface. The middleweight range comes from the reference material. Other division limits are browser tuning values.
- Standard matches have three five-minute rounds at 2.5× clock speed and 15-second breaks. Damage persists between rounds. Judges score damage, takedowns and knockdowns if time expires. Sparring is a single three-minute practice round. Teams fight simultaneously with CPU partners. Eliminate all opponents to win early.
- **Controls** shows the nine keyboard and mouse categories from the settings recording. Highlight a category to read its bindings. Click a binding and press another listed key or mouse button to swap. Reset Keys restores the defaults. P stays reserved for switching views. The Browser section identifies browser additions including pause, skip, middle-click feint, signature selection and timed leg checks. Browser input interprets holds at 185 ms and double taps within 255 ms. The exact Roblox input windows, hidden values and physics are unknown.
- WASD follows the camera. Double-tap movement to slip. X lowers or raises the fighting stance. Press P to switch between automatic broadcast and first-person cameras, or H to view controls. Mouse motion never steers the camera. Desktop fights hide the cursor and request pointer lock on user input when available. Esc releases it and pauses a CPU fight. Online play continues until disconnected. The wheel switches targets. Tap R in teams. In singles, J cycles the three browser signature strikes and R spends a full signature bar.
- Click left or right to jab or cross. Tap Q/E for hooks, hold for overhands or double-tap for elbows. Z/C throw uppercuts. Shift targets the body. Tap F/V for round kicks, hold for teeps, add Shift to go high or Ctrl/R to go low. Double-tapping a kick also goes low.
- Space protects the head. Shift + Space protects the body. Time the low guard against a kick or shot to check, catch or sprawl. F/V sweeps a caught kick. Holding block alone recovers stamina at 94% of the usual stationary rate. Low stamina slows steps, punches and kicks. Clean hits lower the stamina ceiling, especially body shots. The HUD distinguishes current stamina from remaining capacity. A full break restores up to three points of capacity. Impact wears down each arm separately. Head, torso and leg damage affect recovery, mobility and vulnerability.
- Tap G for clinch or double-tap for a collar tie. Use Shift with W, A, S or D for transitions. Shift + G shoots. Keep G down and release Shift to lift, then release G to slam or press Shift again to set down. From the top hold W, then Q/E to punch. R attacks the arm. From below hold S to push, Shift + S to escape and G to rise. The classic touch pad is a smaller contextual set of moves.
- A stoppage replays the final exchange automatically from buffered simulation states. A fight that goes the distance goes to three scorecards, with different emphasis on damage, volume, knockdowns, takedowns and control. The results page offers replay for both outcomes. Space skips the replay and winner announcement. Use Q/E for per-round statistics, 1–3 for celebrations, R for a CPU rematch, F for the next matchup and Enter to return home.
- Sparring, training, custom matches and online play award no XP. Custom matches and training stay out of the match record. Ranked and Career use local progression. Career requires three wins in each of two divisions. Three fighter presets, settings and the last 50 results are stored in the browser.
- The simulation runs at fixed 60 Hz with momentum, inverse kinematics, paired grappling poses and a joint-constrained ragdoll. Low uses a painted audience, reduced resolution and simpler lighting. Higher presets add 3D spectators, effects and on High and Ultra, shadow maps and WebGL 2 multisampling.
## Audio

[The Complex](https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Complex.mp3), [Killers](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Killers.mp3) and [Rhinoceros](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Rhinoceros.mp3) by Kevin MacLeod (incompetech.com) are licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The playlist uses edited, level-adjusted excerpts. The arena and comparison screens use crowd recordings and a synthesized percussion score.

The music and fight effects preload separately. Autoplay restrictions may require a click or keypress before playback. Menu clicks and transitions are synthesized. Arena effects combine edited excerpts from the supplied recordings with generated impact sounds. Some crowd noise remains in individual samples. Music, effects and menu sounds have separate volume controls. Play continues if audio decoding is unavailable.

## Optional online sparring

All CPU game code and assets are served by this site. An already loaded game can continue without a network connection. There is no offline installation or remote account.

Only choosing an online connection starts [PeerJS](https://peerjs.com/docs/). The game uses [shared PeerServer Cloud signaling](https://peerjs.com/server/cloud/) with no developer account, payment or separately hosted application server. One peer hosts the simulation. The guest sends inputs and receives snapshots. A 2v2 or 3v3 match supports two human captains on opposite teams. CPUs fill the remaining places. There is no shared Roblox lobby or spectator service. Neither peer is trusted for ranked results.

- **Private room** uses a random ten-character code. Share the link privately. Anyone with the code can try to join while the room is open.
- **Public search** uses one shared waiting ID per format. One host waits, a second fighter connects, and the host releases that ID for the next pair. It is a best-effort pairing mechanism. Simultaneous joins, ID collisions, abuse, a busy service or a quiet queue can prevent a match. It provides no global directory, skill matching or guaranteed capacity.
- WebRTC may reveal network addresses to peers. [Restrictive networks may require TURN](https://webrtc.org/getting-started/turn-server). The bundled client uses its default ICE services. Their availability and capacity are outside the site's control. No paid relay is provisioned. Failed searches offer CPU sparring. Loss of a connected peer switches the current bout to a CPU after disconnection or timeout.

[Firebase Spark](https://firebase.google.com/pricing) also offers limited no-cost database capacity. It would require a configured project and access rules. PeerJS keeps this small deployment independent of such a backend.

## Dependencies

Three.js 0.160.1 and PeerJS 1.5.5 are bundled under `lib/` with their MIT licenses. The bundled Barlow Condensed 800 Latin webfont is from @fontsource/barlow-condensed 5.2.6. The existing Barlow file comes from the racing assets. Both use the [SIL Open Font License](../racing/OFL.txt).
