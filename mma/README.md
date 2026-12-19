# Breakfall

Launch [Breakfall](../mma.html) through GitHub Pages or any static HTTP server serving the root of this repository. Use a current WebGL-enabled browser. In Node.js 22.12 or later, run `node mma/test.mjs` from the root for the combat and CPU simulation checks.

The Technical MMA menu and weigh-in layouts adapt two screenshots provided by the site owner. Breakfall runs its own fighting simulation and has no Roblox account integration or purchases.

## Controls and sources

The [official listing](https://www.roblox.com/games/100580661895757/Technical-Ragdoll-MMA) describes the fighting systems but does not list every key. A [community gameplay guide](https://www.technical--ragdoll--mma.wiki/en/builds/technical-ragdoll-mma-best-builds) reports left click for jab, right click for cross, Q for lead hook and Space for guard. The [block guide](https://www.technical--ragdoll--mma.wiki/en/mechanics/technical-ragdoll-mma-block) also reports Space. Menu shortcuts follow the screenshots. Other combat bindings are browser defaults. Open **Controls** for the complete mappings.

- **Fight Now** opens Fight Prep. Use T for an on-weight build, R to reset and Space to start. A/D adjusts the selected slider. The midweight interval is taken from the supplied image. Other division limits are browser tuning values. Choose **Save build** to keep a weigh-in for future matches.
- **WASD** follows the camera. In Broadcast use A and D to close or widen the gap. Hold Shift, F or R during a click to change strikes. Space guards high and Shift + Space guards low. Tap V repeatedly to escape from underneath. Switch stance with N and camera with C.
- The white bar tracks the lower of head and body health. Yellow shows stamina. The six body regions change from white to yellow, orange and pink as damage builds. Blocking recovers stamina at 94% of the resting rate when stationary. Hits on the guard damage individual arms.
- In teams, your fighter has a lime ring. Blue marks teammates and red marks opponents. Tab changes targets.

- Fight Now and Quick Match use two-minute single rounds. The judges score damage, takedowns and knockdowns. Teams fight simultaneously with CPU partners. A team wins early by eliminating all opponents.
- CPU sparring lasts up to three minutes. Sparring and online play award no progression. Ranked uses local CPU opponents. Career requires three wins in each of two different weight classes. Changing the build changes the division. All cosmetics are free. Three presets, profile level, the last 50 results and a local leaderboard are stored in the browser.
- Training focus lowers stamina costs for selected moves. Height, muscle and fat affect the build. Weight classes, ratings and damage are game tuning values.
- The simulation uses fixed steps, momentum and joint constraints for falls. Strikes use timed reach, facing and defense checks. Standing poses use inverse kinematics. Grappling uses paired animations. Replay uses a short buffer of recent states.
- Low reduces resolution and effects and omits spectators and shadow maps. Medium adds spectators. High and Ultra enable shadow maps and, on WebGL 2, multisampling. Performance varies by GPU.

## Optional online sparring

All CPU game code and assets are served by this site. An already loaded game can continue without a network connection. There is no offline installation or remote account.

Only choosing an online connection starts [PeerJS](https://peerjs.com/docs/). The game uses [shared PeerServer Cloud signaling](https://peerjs.com/server/cloud/) with no developer account, payment or separately hosted application server. One peer hosts the simulation. The guest sends inputs and receives snapshots. Neither peer is trusted for ranked results.

- **Private room** uses a random ten-character code. Share the link privately. Anyone with the code can try to join while the room is open.
- **Public search** uses one shared waiting ID. One host waits, a second fighter connects, and the host releases that ID for the next pair. It is a best-effort pairing mechanism. Simultaneous joins, ID collisions, abuse, a busy service or a quiet queue can prevent a match. It provides no global directory, skill matching or guaranteed capacity.
- WebRTC may reveal network addresses to peers. [Restrictive networks may require TURN](https://webrtc.org/getting-started/turn-server). The bundled client uses its default ICE services. Their availability and capacity are outside the site's control. No paid relay is provisioned. Failed searches offer CPU sparring. Loss of a connected peer switches the current bout to a CPU after disconnection or timeout.

[Firebase Spark](https://firebase.google.com/pricing) also offers limited no-cost database capacity. It would require a configured project and access rules. PeerJS keeps this small deployment independent of such a backend.

## Dependencies

Three.js 0.160.1 and PeerJS 1.5.5 are bundled under `lib/` with their MIT licenses. The bundled Barlow Condensed 800 Latin webfont is from @fontsource/barlow-condensed 5.2.6. The existing Barlow file comes from the racing assets. Both use the [SIL Open Font License](../racing/OFL.txt).
