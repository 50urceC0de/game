# Nostalgia Game

[Play Nostalgia Game](https://www.nostalgiagame.online/)

Open World loads Apna Mohalla, a shared 3D map. Walk with WASD, arrows or the thumbstick. Drag to rotate the camera. Open Map (M) to set a walking waypoint for the six game sites, Mela, Bagh or Mohalla Chowk. Reach the Patang roof via its south ramp. At the Mela, choose a ride and a free seat. Visit the striped stalls for snacks and drinks. Walk near a venue to watch its live match. Use Watch 360° to orbit, then Free view to walk again.

Choose Play Individual and scroll to Kanche, Patang, Gilli Danda, Boat Race, Cycle Race or Street Fight. For CPU games, choose your gear and press Play.

For online games, create a room and share the invite link or room code. Street Fight uses private team links. Everyone selects their gear and taps Ready to play. Only the host can press Play once every seat is ready. Changing a selection clears readiness. Kanche soil is personal to each player.

## Kanche

 Drag down for power and sideways for aim, then release. Match your scoreboard number to your marble. Gold marks the current shooter. Inactive players’ marbles mark their saved positions and do not block shots. A white dot predicts a clear stop outside the circle and a red dot warns of a foul. The guide disappears for shots that will hit a target. A miss leaves your marble where it stops and passes the turn.

## Vercel setup

1. Run schema.sql once in a dedicated Supabase project's SQL editor. Keep RLS on.
2. Import this repository at its root using Vercel's Vite preset (npm run build, output dist, Node 22+). Keep api/room.js as a server function.
3. Before deployment set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as server environment variables. Never use a VITE_ prefix or commit keys. Redeploy after any changes.
4. Open the deployed URL in separate browser profiles. Create a two-seat room and join via the copied URL. Confirm both selections and press Play as host. Verify both clients see the same shot, wallets and turn.

## Local test

Node 22+. Run npm ci, npm test, npm run build and npm start. Open http://localhost:3000 in two independent browser profiles. Without database credentials the local server uses volatile memory. Vercel requires the database.

## Rules and limits

Each seat contributes 20. Captures go to the shooter, including on a foul. A successful shooter continues from the resting position. A miss passes play. Gold stopping inside eliminates the shooter. The last active player receives all remaining marbles. Empty circle ends play. Host can restart with fresh round wallets.

Server computes planar Rapier physics and clients poll every 900 ms for recorded frames. Room revisions reject conflicting writes. Guest identity is browser-local. Refresh the room URL in the same browser to restore your seat. Exit Game releases a lobby seat or forfeits the current round. Host duties transfer to the first remaining participant. Closing the tab alone keeps the seat reserved. There is no abandoned-seat timeout yet. Clear stale rows manually. The aiming hand flexes and flicks on release. Sound is not implemented yet. Add rate limits and automatic room expiry before large public use.

Touch devices default to a fixed overhead view. Drag opposite your intended shot anywhere on the field, then release. Open Soil to change the ground locally for this room or toggle the fixed camera. The host’s initial ground is the default for all participants.

## Open World multiplayer

Apply world.sql once after schema.sql. The server uses the same Supabase environment as individual rooms. The client sends movement snapshots via POST /api/world every 200 ms while active, less often while idle. Service-only PostgreSQL sessions expire after 18 seconds of silence. Each tab has its own guest identity. A new arrival gets the lowest world with a vacancy, up to 4 seats per world. The server returns nearby players within 35 metres on each axis and a world-wide count. Shift runs, Space jumps. Mobile has Run and Jump controls. Without WebGL 2 a lower-resolution software renderer draws the same map.

These are casual guest sessions, with client-reported positions. Capacity is a seat limit, not a production throughput guarantee. Monitor request rates and database load before a crowd event.

## World games

Every world has six independent two-seat arenas. The closest venue within 21 metres is streamed. The server advances the shared round on nearby player requests, using the existing nostalgia_rooms table. Empty venues consume no polling traffic. After a minute without updates, a fresh CPU match starts on approach.

Join a CPU match to start a new 4.5-second countdown. A second guest can take the other seat before play. Join next reserves a seat for the following round. Stay nearby to keep a reservation. Leave match releases the seat immediately. After 12 seconds without arena updates, missing players are replaced by CPU. Rounds last up to 45 seconds.

- Kanche uses aim, shot power and the marble physics engine. A stalled turn is taken automatically.
- Patang uses Turn, Pull, Release and Jerk. The score shows lives.
- Gilli Danda uses Lift followed by a timed Strike. The fielder taps Catch early to chase the landing.
- Street Fight uses automatic approach. Punch, Kick, Guard, Grab or Escape. The score shows HP.
- Cycle and Boat use repeated Pedal or Paddle taps. The score is metres out of 75.

## Mela rides

Walk inside the fair and tap Mela rides. Choose Giant Wheel (12 seats), Columbus (6), Merry-go-round (10), Toy Train (4) or Dragon Boat (6). Select a numbered seat, tap Sit and drag the camera to look around. Leave ride returns you to the spot where you boarded. The rides run continuously on a shared server clock. Nearby visitors see seated avatars.

Seat bookings use a single revision-checked record per world in nostalgia_rooms. Leave ride frees a seat immediately. Disconnected guests lose their seats after 15 seconds without a heartbeat. Mobile menus and character selection follow the device orientation. Only gameplay rotates on portrait touchscreens.

## Mela street food

Walk to the front of a striped counter inside the Mela. Tap an item for a free serving. The vendor hands it to your avatar. Walk with it or tap Eat or Drink to finish it in three bites or sips. Finish your serving before taking a ride, joining a game or ordering again. Nearby players see the same food and actions through the existing world profile updates. Food is cosmetic, with no payment, inventory or gameplay bonus.

From left to right when approaching the gate from the square, the four menus offer jalebi, samosa and chai / golgappe and bhel puri / kulfi, sugarcane juice and candy floss / aloo chaat, pav bhaji and chowmein.

### Open World street recordings

The game uses a trimmed mono sprite in public/assets/mohalla-street.mp3. Each slot lasts 2.5 seconds with a 100 ms lead-in. The first two recordings have crossfaded two-second loops.

- Mixkit [Car ignition #1535](https://mixkit.co/free-sound-effects/car/), [Motorcycle engine working #2721](https://mixkit.co/free-sound-effects/motorcycle/), [Bike bell ring #595](https://mixkit.co/free-sound-effects/bicycle/) under the [Mixkit Sound Effects Free License](https://mixkit.co/license/).
- DRAGON-STUDIO [Cow Moo #390282](https://pixabay.com/sound-effects/nature-cow-moo-390282/) and three excerpts from [Dog Barking #406629](https://pixabay.com/sound-effects/nature-dog-barking-406629/) supplied by the project owner, [Pixabay Content License](https://pixabay.com/service/license-summary/).
