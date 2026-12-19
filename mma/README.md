# Breakfall

Launch [Breakfall](../mma.html) through GitHub Pages or any static HTTP server serving the root of this repository. Use a current WebGL-enabled browser. In Node.js 22.12 or later, run `node mma/test.mjs` from the root for the combat and CPU simulation checks.

Breakfall is an original browser MMA game. Its controls, fighter art, animation, arena, menus, balance and rules were designed for this site. The [Roblox listing and trailer](https://www.roblox.com/games/100580661895757/Technical-Ragdoll-MMA) describe the sport, composition-based fighters and mode categories that informed the brief. [Community coverage](https://www.destructoid.com/technical-ragdoll-mma-codes/) discusses cosmetic rewards. This game has no Roblox account, currency, code redemption or season integration.

## Playing

Open **Controls** for the keyboard reference. Walk forward with W until you are within reach. Start with J and K, then step away with S to recover. White shows the lower of head and body health. Lime shows stamina. Guard before impact. Ground escapes and submission attempts build over several presses. In teams, your fighter has a lime ring. Blue marks teammates and red marks opponents. Use Tab to switch targets. Switch cameras with C.

- Fight Now and Quick Match use two-minute single rounds. The judges score damage, takedowns and knockdowns. Teams fight simultaneously with CPU partners. A team wins early by eliminating all opponents.
- CPU sparring lasts up to three minutes. Sparring and online play award no progression. Ranked uses local CPU opponents. Career requires three wins in each of two different weight classes. Changing the build changes the division. Finishing eligible fights earns XP that unlocks gear colors. Browser storage holds all progress on that device.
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

Three.js 0.160.1 and PeerJS 1.5.5 are bundled under `lib/` with their MIT licenses. Barlow is loaded from the existing racing assets under the [OFL](../racing/OFL.txt).
