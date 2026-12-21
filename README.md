# Eden’s Purr — Online Arena

## Run the game

Use Node.js 20 or newer. From the project root run the following commands.

```sh
npm ci
npm run verify-files
npm test
npm start
```

Open [localhost on port 3000](http://localhost:3000). For a multiplayer check, open a second browser profile or private window. Start both players at the same level in the same region within the first 10 seconds of round one. A later start places the player in another available room.

The repository and ZIP contain the runnable project. No unpacking script is needed. The Node server serves `public/index.html`. The root HTML entry is for a static host and opens practice mode. A static host cannot run the multiplayer server. The browser needs WebGL. The game bundles Three.js, compiled utility styles and inline SVG controls. Google Fonts is optional.

## Help, reports and installation

Open **Help & install** on the main menu. You can also use **F8**, the Arena report button, the Explore menu or the startup graphics warning. Describe the issue in 8–1200 characters. Your profile, mode and category are included. You can optionally include viewport size, touch capability and standalone app mode. No screenshot, private save or full device log is attached. **My reports** shows your ten latest submissions and their current status. You can file up to five reports per hour per profile.

For the standalone app, open **Help & install → Install** over HTTPS. Confirm the browser prompt or follow the browser menu instructions. The game needs an internet connection at startup. The service worker stores only the reconnect page and its icon. It never stores sessions, account data, reports, cloud slots or builds.

## Admin dashboard

1. Use **Cloud saves** to sign in with Google and copy the public friend code shown there. Keep recovery keys private.
2. Set the server variable `EDEN_ADMIN_CODE` to that exact code. Restart the service. Leave it empty to disable administration. A friend code identifies a player and never acts as a password.
3. In the same browser, open **Help & install → My reports → Admin dashboard** or visit `/admin.html`. Sessions from before migration 008 and sessions created via recovery must sign out and back in with Google. Sync saves before switching profiles.
4. Review, resolve or reopen reports. Search players by name or code. Pause multiplayer on one profile for 1 hour, 24 hours or 7 days, or restore it early. Each action requires a reason and appears in the action log. Pauses disconnect live sockets and block joins until expiry. Players retain saves and can send reports. Reload to rejoin after a pause.

## Maine Coon cats

Choose a cat in **My cat & settings**. Sterling, Patches, Honey, Cocoa, Snowdrop, Tigerlily, Marmalade and Eclipse share one Maine Coon model. The profile name stays independent of the coat. Existing profile keys and unlocks are preserved.

The [Grab3D Maine Coon](https://grab3d.com/models/animals/maine-coon-cat/) is a static, AI-assisted CC0 asset. The game shares a 31,804-triangle mesh with meshopt compression and a re-encoded 2048 px JPEG atlas. The coat shader handles markings, eye colour, movement and blinks. The built-in cats remain available if loading fails. See [the asset license](public/maine-coon-LICENSE.txt) and [Three.js license](public/vendor/three-LICENSE.txt).

## World models

The menu, Arena, Explore and tunnel worlds use 273 unrigged assets from Grab3D. The five local GLB packs total about 11.8 MiB. See [the inventory](public/models/sources.json) and [license](public/models/LICENSE.txt). No requests to Grab3D are needed when playing. The game uses Three.js r128 and a local [meshoptimizer decoder](public/vendor/meshopt-LICENSE.md).

The cats in the village, kitten families, story encounters and mini-games share the player's Maine Coon geometry. Coat, eye colour, size and motion are separate per character. The six companion slots retain their original names, gifts and unlock progress. Pip is a rabbit, Ember a dragon, Sol a fox, Lumi a bee, Pebble a penguin and Wisp a butterfly.

Model dimensions are measured after loading. Static copies share geometry and materials. Dense plantings use instancing. The Orchard Cottage assembles Grab3D modules around an open 5.2 m doorway, a 21 m wide floor and 6.65 m storeys. The fifth pack contains the detached cottage roof, floor tiles, wall panels, fittings and furnishings. The blue pet bed uses the open bolster model from Grab3D. Room layout, interaction ranges and builder previews share the item dimensions. Owners and visitors resolve the same saved positions, with conflicting older placements moved to clear spaces. Site terrain, course collision surfaces, some moving mechanisms and special effects still use custom geometry alongside the imported pieces. The original art also supplies fallbacks if a pack fails to load.

Solid props use oriented boxes or cylinders. The cat can slide along walls, pass through open gates, hop low barriers and move through grass. The camera also checks overhead cover. Sprint and movement sway respect reduced motion.

The 16 animal models come from Grab3D’s high-detail Animals catalog, optimized locally for the browser. European robins take off when approached, snowy owls perch near the house and woods, and a group of crows followed by bald eagles flies past every 10–15 minutes on the Explore clock. Their flight uses procedural wings on static bodies.

## Player menu

- **Artifacts** replace outfits. Existing unlock IDs carry over to the 30 floating collectibles. Choose None to clear the slot. Hats are separate.

- **Daily** lets you claim a login bonus of 50 points. Consecutive claims add 10 per day up to 110. Each day brings orb and boop targets and a three-round finish goal. Claim completed rewards before midnight UTC.
- **Artifacts** includes Sky Wings and Star Orbit. **Hats** includes Heart Pin. One charm can accompany a regular hat and artifact. Your previous charm purchases still work. Spotlight uses the same lighting as the menu. Drag to inspect the cat and scroll to zoom.
- **History** shows your last 20 match results, including eliminations. **Global ranks** shows the best positive score from a completed public match for each guest profile across regions. Tied scores share a rank. The board includes the top 50 profiles and your own qualifying result.
- **Private room** lets you create a six-character code or enter a friend's code. Each friend needs a separate browser profile or device connected to the same server. At least two players must join. Mark yourself ready and the game starts when everyone is ready. The lowest personal level sets the arena. Private matches count for daily goals and regular points. Levels and global rankings stay unchanged, and the level clear bonus is disabled. Choose Leave room to return to public matchmaking.
- After elimination, choose **Spectate** to follow a remaining cat. Switch with the on-screen arrows or left and right keys. Exit or press Escape to leave. Spectators cannot score. At the end of round three, the podium shows the three highest scoring finalists and stays up until you select **Back to lobby**.
- Static practice saves daily goals, unlocks and history on that browser. Private rooms and global rankings require the online server.

## Explore & build

Choose **Explore & build** in the lobby and name a new world or load one of three slots. Leave a private room before exploring. Explore with your equipped cat, no overall countdown, damaging obstacles or idle penalties. Use the normal movement controls, hop on mushrooms or press Space to dash.

- Approach a pickup and tap **Collect** or press **F** within 1.8 metres. Walking past does not spend it. Magic orbs grant 35 house points and take 50 seconds to return. Yarn grants 20 and takes 35 seconds. Watch the timer for the next return. Pickups move to new spots away from cottages.
- Online Explore shares 40 pickups per region on one running server. The first successful claim removes the item for everyone. A lost connection pauses collection until the field syncs again. A server restart creates a fresh field. Offline practice keeps a separate field and saves timers per world.
- Tap the direction indicator to cycle through the nearest pickup and four discovery gates. Each gate grants 100 points on the first visit in a world.
- Tap **Moonbell** or press T to follow the compass. Walk into the first circle, hop in the second and purr in the third. Earn 250 house points in total and a Moonbell garden arch once per slot. Your place on the trail and your sky preference are saved.
- Use **View** to try a piece with its required structure before buying. Previews stay private and disappear on closing the shop. Switch between purchased roof colors for free, peek inside the cottage or add a lily pond and swing to the garden.
- Open **Cat house** with B anywhere to preview your plot and spend points. Start with the floor, walls and roof. Select **Furniture → Move** to reposition in half steps, turn by 45 degrees or move furniture upstairs. Store furniture and garden items and put them back for free. **Go home** (H) returns you to the cottage.
- Open **Neighbors** to visit a cottage or walk to a labeled plot. Browse six homes at a time. Players on the same server region see one another’s layouts across match rooms, even while the owner is offline. Only the owner can edit a house. The shop always changes your own plot.
- Loading a slot shares its placed items by default. Uncheck **Share this house on my server** in **Neighbors** to remove that slot from view. Deleting the save also removes its listing once synced. Saving offline queues changes for reconnection in the same browser. The server stores a display copy per account and slot. Visitors see the owner's display name, slot and placed items. Save names, points, pickups and stored items stay private. The display copy cannot restore lost saves. Hide shared plots before clearing site data.
- Each slot saves your position and camera, pickups, house points, visited gates, purchases and placed items in browser storage. Saves happen after pickups and purchases, every five seconds and on page hide. Use **Save** or **Save & exit** before closing. Reopen the same site in the same browser profile to continue. Clearing site data or ending a private browsing session can erase these worlds. House points stay separate from match rewards and rankings.

### Explore controls and the Guardians

The top bar shows the current region, weather and level. The location opens the illustrated map. Pick a landmark to travel to its tunnel or choose Home. The red dot is your approximate position. The backpack shows resources, seeds and harvests, with shortcuts to the wallet, collections and house inventory. The paw opens eight quick actions. The menu contains all other destinations and Save & exit. Use **I** for inventory, **L** for the map, **X** for the paw wheel and **N** for the menu.

- **The Guardians** starts a five-chapter quest. Track the gold trail or travel near a clue. Investigate both sites in each chapter and choose a permanent change for this save. Each chapter grants 125 house points. The combined choices determine the final sanctuary. Older saves start at chapter one.
- **Sky watch** appears when an event is active. Look north for eclipses, watch for northern lights, starstorms and rainbows, or chase a moving star during a shooting star or meteor shower. Each star window pays 45 house points once per slot. Events use the island clock and selected day or night lighting. Weather keeps its five-minute cycle.
- **Cat voice** previews happy calls, sleepy sounds, chirps, purrs and excited calls. Adjust pitch up or down three semitones. Mute reactions separately from manual meows. Sound effects must be enabled.
- **Starlight Square** expands Camp Starlight. Visit the stage to play chimes or drums for the square and dance. Use Social by the runway to vote, try headwear or download a group photo. Build the lookout together, share the bonfire and hunt for treasure.
- **Hide & seek** needs 2–8 online players on the same regional server. Join at the square. Once the second player joins there are ten seconds to hide and 45 seconds to search. The seeker presses Search within 3.8 metres of each hider. Leaving the square withdraws you. The server checks positions and deadlines using the same reported movement as the other multiplayer activities.
- Chapter choices, voice settings and star rewards use local save slots. A storage warning means the latest changes have not been saved. Check the status in the menu before closing. Restore in the slot list rolls back to the previous recovery copy.

### Beyond the island · Phases 7–10

Open **Explore & build**, load a slot and choose **P → Beyond the island**. The island guide also opens from **N** or Island trails. Start with **First steps** for a three-part tutorial. Use **G** at the gold rings, **E** to hop and **L** to rotate the relief map by dragging or using the arrow keys.

- Light the lanterns in a new Whisperwood layout each visit. That stamp or the restored star key opens **First Light**, where Adam and Eve unlock a wearable orbiting star.
- Restart two fairground rides, retrieve the pearls from Pearl Court, carry letters across Canopy Town, or steal a fish in the Giant House. In the kitchen, dodge the vacuum, hide in a box, knock down a cup and climb the curtain to the fridge.
- **Hollow Ward** requires two cats at opposite switches. Solo rehearsal teaches the escape route. The full co-op escape earns a passport stamp.
- In **Rainbow Bridge**, add up to six memorials, each with a name, short note and optional square photo. The browser crops JPEG, PNG or WebP images up to 10 MB. The resulting thumbnail is private to the save and included in cloud backups. Ring the bell even if you prefer to leave the garden empty.
- The **Island Festival** stays open. The parade runs alongside the food stalls and fireworks. Complete the timed lap to receive a temporary lantern crown and points once per ten-minute festival window.
- Walk west from the cottage to see residents commute, shop and visit each other. Look for nesting twigs, ducklings, squirrels, butterflies, seasonal flowers, falling leaves and winter ice. A separate marker at each restored landmark remains after rotating emergencies.
- **Household** opens the existing family tree. Care and learned tricks change kitten personalities and walking formations.
- **Friends & gatherings** offers birthday tea, a rooftop dance, a picnic and a beach party. Share the invitation with up to seven more players in the same region. For island hide-and-seek the host starts a 20-second hiding period and has two minutes to search near hiding places. Hiders can use crates, bushes or dressers. Leaving the island ends your participation. Leaving as host closes the group. Use the five nearby gestures to interact on the main island.
- **Neighbourhood & co-op shops → Neighbourhood** lets you share a snapshot of your furnished sunroom. Re-share after editing or stop sharing to remove it from future visits. Neighbour Street connects shared rooms on foot. Once the gazebo is built, spend a strawberry or pumpkin crate on a café or shop order. A second neighbour has three minutes to serve it. The cook earns ten regional coins and the server earns six.
- The opening camera respects reduced motion. On Auto, sustained slow frames reduce the drawing resolution, shorten the foliage range and suspend water reflections. The camera checks both edges of the view near walls.

#### Accounts and cloud saves

Open **Cloud saves** from the main menu. Local Explore saves continue every five seconds. **Automatically sync on this device** is opt-in for each player and browser. All three slots, including memorial pictures, are included. While playing, uploads are grouped over 15 seconds. **Save**, **Save & exit** and **Sync now** also request a sync. Wait for **Cloud synced** before changing devices. Offline changes are retried on reconnect or on your next visit. Server slots have a two-million-character limit.

When a device has an empty slot, sync can restore a cloud world. Deleting a local slot leaves the cloud copy intact and prevents automatic restoration there. Newer cloud progress never replaces a world being played. If two copies diverge, open **Cloud saves** and choose **Back up slot** to replace the server copy or **Restore slot** to use the server copy. The server rejects stale revisions. Switching accounts separates the local Explore slots on that browser.

A recovery key grants access to the profile, wallet and backups. Keep it private. Creating another key replaces the previous one. Recovery consumes the key. Make a fresh one after recovering.

Google sign-in is optional. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure a Web application with the exact game origin under **Authorized JavaScript origins**. For this deployment the origin is `https://edens-purr-online-arena.onrender.com`. Set the public ID in Render as `GOOGLE_CLIENT_ID` and redeploy. There is no client secret or redirect handler for this popup flow. Without an ID the button stays hidden. For testing, allow the intended Google test accounts.

Open **Cloud saves → Sign in with Google**. First sign-in links the current guest. An existing Google identity switches to its original cat without merging wallets or worlds. Before switching, keep a recovery key for any guest you want to revisit. **Sign out** revokes this browser's server session. The game stores the provider's account identifier. It does not store Google passwords, email addresses or Google ID tokens.

The server runs migrations through 008 on startup. Production requires PostgreSQL, a private session secret, HTTPS and the exact public site origin. A single running server hosts the live gatherings. Ongoing activities end at restart. Profile backups, neighbourhoods and trading persist separately.

### Immersion in Explore

Press **P** on the main island or tap the phone icon to open **PawPhone**. Press **1** to purr in Explore. The phone is available between activities.

- **PawMaps** sets a walking waypoint and opens **Chimney Lane**. In this parkour area, use **G** at the oak or drainpipe to climb. Move toward the next numbered roof and press **E** to hop. Your cat catches close misses on the way down. Balance across the wall, light all seven roofs and ring the bell for 65 points. At street level, try the box, narrow arch, sofa and cookie jar.
- **PawWeather** shows the next four weather changes and can guide you to shelter or a rainbow treasure. Each rainbow has one chest per save slot. Look for wildlife running for cover in storms, puddles in the rain, snow building up and melting, and fireflies on mild nights. Seasons change every three real days. Reduced motion suppresses lightning flashes.
- **PawChat** opens friends and invitations. Send messages and **PawGram** photo previews to accepted friends online in your region. The inbox holds the last 30 messages for this Explore session. Only the selected preview is sent, up to 180 pixels on its longest side. Use **PawCam** to take pictures.
- **PawMart** opens items, trades and shops. **PawBank** shows points, orders and income from hired workers. **PawTunes** remembers your music choice for this slot. Player exchanges need the online server. The rooftop course, weather and personality work in practice.
- **My personality** tracks Adventurous, Sleepy, Gentle, Curious, Social, Mischievous and Hunter habits. Repeat activities to shape your cat’s idle reactions and greetings. Your chosen **My cat** trait stays in place. Older saves start with empty habit meters.

### Purrington, neighbourhoods and cinematic view

Start **Explore & build** on the main island. Press **P** to open PawPhone or **N** to search the Explore menu. Use **G** at action rings. Your current Explore slot keeps local rewards and property. Older slots get city data on their first visit.

- **Island trails → Purrington → Ride to Main Street** opens the city. Visit Rumi near the west crossing, deliver medicine to City Hospital once per UTC day, resolve a rivalry, or head to the arcade for laser and shadow chase. The two subway stops jump between the ends of town. The night market follows the light setting when you enter. Each flat costs 140 house points and reuses your cottage annex furnishings.
- **Island trails → Restoration** rotates through five emergencies at ten-minute intervals. Complete three tasks and return to the supply tent. The repair is visible for that event and the restoration record stays in the slot. **Legendary pets** lists six companions and their unlock conditions. Visit the forest rabbit gently, check the nest, and take a companion on a search for hidden caches.
- **PawMail** carries birthday invitations and friendship gifts. **PawJobs** takes you to Bellflower for shifts or offers delivery contracts. **PawEstate**, **PawTaxi** and **PawNews** link to property, free fast travel and event updates. **PawTube** captures up to eight seconds of silent canvas video in supported browsers. Download the clip before leaving Explore or recording again. Clips stay on your device.
- **Island trails → Community** uses the online server and your current region. Create a neighbourhood and share its eight-character invitation with up to eleven neighbours. Contribute to the square, grow strawberries for everyone, or host a lantern festival. The neighbourhood lasts until the last member leaves. The server needs persistent storage for progress to survive server restarts.
- **Market & auctions** uses the same regional wallet and trade crates as shops. Supply affects prices. A bid reserves coins, outbid players receive refunds, and three-minute auctions settle on the next community request. The courier desk pays 22 coins for delivering the requested crate to the Purrington vet within three minutes.
- **Course studio** supports hurdles, treasure hunts and hedge mazes. Place 3–12 numbered markers, test locally, then publish to get a code for friends in your region. Publishing again updates the same code.
- Press **V** on the island to orbit your cat with the HUD hidden. Press **V** again, move or tap to exit. Reduced motion keeps the view still. The optional **Cinematic** desktop graphics preset increases shadow resolution. High and Cinematic add forest light shafts. Scenery detail scales with the selected preset and distance. Use Medium or Low on slower devices.

### Island trails · Exploration and personalization

Open **Explore & build → P → Island trails** on the main island, or choose **Island trails** in the Explore menu. Use **G** or the action prompt at the gold rings. Leave an outing with **Go back** or **Back to island**. Each Explore slot keeps its own achievements, rooms and purchases. Reloading returns you to the island.

- **Pip’s stall** changes location and offers five of eight finds each day at midnight UTC. Read the clue or travel nearby. Spend house points on treasure charts, a prism, a mask, furnishings, a mysterious scroll or a speckled egg. Check **Keepsakes** to follow a chart or see what you unlocked. The owl hatches after ten real minutes.
- **Rescue call** changes every ten real minutes. Help a kitten, repair a bridge, land a balloon, turn away pirates, clear a flood or find a passenger. Online responders share three objectives on their regional server. Everyone must make their own final delivery before the call ends. Each delivery pays 65 house points plus 10 per shared task you performed, once per slot per call. The dawn prism adds 15. Practice supports solo rescues.
- **Underbough** has a junction and three underground shrines. Enter from the menu or the shed hatches west of the cottage and near the eastern gazebo. Board at the lantern and hold A, D or neither at the fork. W speeds up and S brakes. Take a seal, walk back to the cart and ride to the lantern. All three seals are needed for the sanctuary.
- **Saltwind** offers scooter, kart, roadster, sailboat, fishing boat and glider circuits in a dedicated bay. The minecart runs on the Underbough tracks. Use WASD, arrows or the touch stick. Push forward to accelerate, steer left or right and pull back to brake or reverse. The glider gains altitude with speed. Follow the four gold gates. Each vehicle earns 35 points for its first stamp.
- **Cottage annex** adds a sunroom, library, aquarium and rooftop garden alongside your existing cottage. Select a room, add a piece, drag it or tap the plan, rotate it in 45° steps and save. Place up to 40 items across your rooms. Wallpaper and floor choices apply across the annex. Host a concert at the piano during a house party.
- **Lantern camp** opens a clearing themed after the nearest region. Pitch a tent, light the fire, roast fish and share supper. Friends can divide those tasks. Each player can then watch the stars until dawn and find a visitor’s gift. Bring an active companion. Rewards reset each island night, every 12 real minutes.
- **Adam & Eve** starts a separate story about the first guardians. Follow Adam closely, chase Eve and bring the key and shrine seals to the arch. Return to the unlocked sanctuary to call both cats. **Keepsakes** reveals six hidden titles as you play. Equip one for an orbiting accessory, a glow and a new greeting from Pip.

For group play, host a camp, house party, roadster, sailboat or fishing boat. Send the eight-character code in the activity heading to people you want to invite. Anyone with the code in your region can choose **Join a friend**. The driver controls the vehicle and the passenger follows. Camps and parties support up to 12 cats. Parties show guests a snapshot of the selected room. Leaving as host ends the outing. Online groups live in memory on one server. Rescues use reported positions and local rewards, separate from the regional wallet.

### Island adventures

Open **Explore → Places & stories → Island adventures**. Use **G** or tap the action beside a gold ring. **Go back** or **Back to island** returns to your starting point. The island clock continues independently of the lighting setting.

- **The Midnight Express** stops at Platform 12 at island midnight, once every 12 real minutes. Check the countdown in Journeys. The train arrives over four seconds and leaves 90 seconds after midnight. Talk to Clover, search the carriages and return the watch. Solve the stationmaster’s riddle for 80 house points and one stamp per departure. Five routes rotate with the clock. The last one changes between four islands as you solve its riddles.
- **Briarhold Castle** swaps the guard room and royal library on alternate visits. Look for the guard room off the central path and the library door in the garden. Unlock the bookcase, descend the stairs, follow the order of the prison seals and enter the tunnel. Keep clear of the sleeping dragon while claiming the throne and the 105-point vault.
- **The Starling** brings 2–6 players on the same regional server together. Gather for up to three minutes and start at the chart table. One cat reads each chart and a different cat steers from the left or right anchor. Finish three channels with at least one hull point. Dive to the wreck and stand on both shells at once to unlock the vault. Open it within five minutes of departure to earn 120 house points per crew member. Losing the last partner ends the expedition.
- **Village** opens Willow Rise. Buy land for 25 points and construct one of 13 buildings on its designated lot. Hire a local cat for 40 points. Each worker earns two points per hour for up to eight hours between collections. Restore the market to collect in person, plant three fruit and ornamental trees, or visit the latest grown kitten’s household. Trees grow once per real day and mature after three days, even offline. Inspect a tree or check Memories to see its growth. Every grown kitten’s household is accessible from Memories.
- **Shops** has seven businesses and three interior styles. Take a customer’s order, find the labelled item and bring it back for 12 points, or 16 with a worker. Opening a shop online lists it for other players in your region until you leave. Choose **Find open shops** to drop by. Visitors can greet customers and browse displays. Purchases and worker income are personal to the owner.
- **Memories** tracks Willow friendships and village changes. Talk to residents at least 12 real minutes apart to build up to five hearts. Look for wildlife families an hour after release. A Snapshot frame cycles through saved photos every 12 seconds unless you pin a favourite in Photos.

Personal progress and house points stay in the local Explore slot, including in online play. Reopening a save returns to the island and ends any temporary excursion. The server coordinates crews, room membership, action order and proximity using reported poses. Shop listings include the host’s display name, business type and décor. The full album, village save and house points stay private. Offline play supports the train, castle, village and NPC orders. Real visitors and crew voyages require a running server.

### Field notes and feline senses

In Explore, open **Home & friends → Field notes**. Select a trail, then follow the coloured paw prints and compass. **Q** or **Senses** toggles the view. Use **G** or tap the action when you arrive. Paw prints point toward a destination, so steer around obstacles along the way.

- **Family** lets you visit grown kittens in their new homes. They remember their guardian and tricks, and become lake fishers, village bakers or treasure hunters. Look for a visitor at your cottage one day after a kitten leaves, then three days after each welcome.
- **Eggs** tracks five discoveries. Bring them to the cushions on your cottage floor. Once incubation starts, Woodland takes 30 minutes, Ocean 2 hours, Crystal 6 hours, Celestial 12 hours and Dragon 24 hours, including time offline. Hatch them at home and pick one travelling companion.
- **Rescues** lead to a trapped fox, scattered ducklings, a stranded squirrel, an injured owl and a lost deer. Allow 30 seconds for recovery before release. Return after an hour to hunt for a gift, then once a day.
- **Dreams** appear eight seconds into every other cat bed nap, starting with the first. Enter with **G**, follow three clues and wake up on the floor where you started. Each of the six dreams unlocks a different decoration. Choose one to display at home.
- **Instincts** guide your cat's ears, gaze and reactions to wildlife. Try catching a falling leaf, swatting yarn off the table and walking the fence at the Sunflower Fields play garden. After exploring away from home, look for a feather near the cottage.

Field notes progress belongs to the current local Explore save. Family visits and dreams are private. Reloading during a visit or dream returns you to the island.

### Bellflower Square and family life

In Explore, choose **Town & family → Visit Bellflower Square**. You can also travel from Willow Village. Approach the counter and press **Visit**. Use **Town → Town directory** to mark a shop with a gold ring.

- **Little Paws** lets you name up to four kittens per save. The guardian passes on colours and markings. Each kitten grows up in 48 real hours, faster with care. Brush or feed once a minute, or share snacks from the market and café. Bond levels 1, 3 and 5 unlock leap, twirl and bow. Open **Explore → Home & friends → My kittens** for all four live countdowns and family portraits. Kittens walk side by side behind you. When grown, each says goodbye in open Explore, runs into the wild and frees a spot. If you were away, you see the farewell on your return. The four most recent grown cats can be guardians.
- **Orchard Market** sells apples and **Buttercup Café** sells buns. **Velvet Boutique** and **Oak & Linen** rotate one lantern and one garden chaise every Monday at midnight UTC. Equip, store or resell items under Inventory. **Starlit Cinema** shows two short illustrated stories.
- **Shifts & careers** offers deliveries, cooking, farming, photography, fishing and treasure hunting. Follow the gold ring, then use Travel for the next district. Save or download your photographs. Reel in during the bite and read temple carvings backwards. Each completed shift pays 30–40 coins. Every third shift adds a moon crystal. Only one shift can be active per wallet.
- **Inventory & player shops** lets you sell trade crates directly or list up to four for 1–99 coins each. Listed crates are reserved. Buyers and sellers use the existing regional exchange. Each account starts with 30 coins per region, shared across slots. Offline practice uses a separate wallet in each save. Offline progress never merges into the network economy. Family history, care and photos are local. Purchased cosmetics are rendered locally.
- **Drowned Quarter** links to Whisker Atlantis. Hop inside an air bubble to glide, greet dolphins and turtles, and explore the coral arch and shipwreck cabin. **Amethyst City** links to the underground railway. Follow either mine tunnel toward the crystal avenue and temple. Both districts are also accessible from the town menu.
- Moonlight Lake uses a throttled reflection pass near the water. Low graphics uses sky colour and ripples instead. Terrain beyond the playable boundary is scenery.
- The existing exchange migration also stores town balances, shifts and shop listings. The server checks step order, reported district, proximity, delays and prices. Local puzzles, actual photo content and player movement are client-side. Keep rewards within the game.

### Festivals, photos and friends

- Open **Calendar** to play any of six festival trails. The first clear of the featured trail in each save awards 100 house points, themed headwear and a garden ornament. The in-game schedule uses UTC months. New Year runs in January and February, cherry blossom in March through May, summer beach in June through August, Halloween in September and October, Diwali in November and Christmas in December. These are game seasons, independent of actual holiday dates.
- Open **Camera** on the island to frame nearby cats, choose a pose, turn, tilt, zoom or switch to cat-eye view. Download full-size pictures separately. The private album holds six compressed pictures per local save. Back up favourites before clearing browser data.
- Both players open **Friends** on the same regional server. Share a PURR code, send a request and refresh to accept it. Invite a friend to a cottage with a deck, gift a trade crate or stand within nine metres to sit, nap or hop together. Check in together at three marked gates for lanterns and the twin star halo. Friendships use the same regional ledger as the trading post.
- Look west of home at night. A blue-eyed visitor appears briefly and leaves a trail to another island. Follow the tracks and finish a task at each stop. Trail progress saves between visits. The cat watches over the arch after the journey.
- Watch grass bend, birds take flight, snow and sand retain paw prints, and rain bounce off cottage roofs. Enable sound for local ambience.

### My cat and the Lantern Deep

- **My cat → Personality & friendships** lets you choose among six temperaments. Favourite snacks and resting spots develop through use. Walk together for one bond point every four seconds, up to 100. Your cat greets you after an hour away.
- **Visit garden** takes you to four beds. Choose a seed, plant, water and return when ready. Every third pickup grants a seed. The greenhouse shortens growing time by 35% and gives three crops instead of two. Feed your cat or sell produce for house points at the garden or Maple’s bakery.
- **Underground trails** marks three entrances. Spore Hollow always opens. Rainfall Grotto needs rain or mist. Last Station needs snow or a breeze. Walk up to the arch and choose Descend. Meet the three keepers, ride the cart and look behind the waterfall.
- **Explore abilities** lists ten toggleable unlocks from level 5 through 100. Use Hop a second time for a double jump, hop beside cottage walls to climb, and repeat Hop to gain height during celestial flight. Glide activates during descent. Teleport to previously visited gates from the abilities list. Skills stay on the main island.
- **Cat house** now offers a reading room, balcony, greenhouse, trophy shelf and market stall. Under Furniture choose Move and drag on the floor map. Rotate in 45° steps. The shelf displays one cup per four achievements, starting with the first achievement. Display counts for trophies, catches and market designs sync with shared layouts.
- **Trading post & guestbook** uses server-side trade crates per player and region across slots. One-for-one barter reserves each offered crate until a swap or withdrawal. Post up to four offers, craft designs and unlock a copy to display. Installed items, house points, personal collections and botanical inventories stay in your save. Fishing, butterfly rounds, harvesting, cave entrances and the hidden vault can award trade crates. Use **Neighbors → Shop & sign** to browse a neighbour’s offers or leave a preset message. Each visitor has one current message per host. The book keeps the last 24.
- The market requires an online session. Migration 005 runs with the other database migrations. Each regional exchange serializes transactions using a locked ledger row in PostgreSQL or the development save lock. Bonus checks use reported location, activity and cooldowns. They do not verify every local action. Keep the economy cosmetic and review before scaling to large regional populations.

### Tunnel arcade and Explore levels

Open the Explore atlas, choose a game and walk through its arch. Press Play inside the tunnel world. Back to island returns you to the entrance. The island itself has no time limit. Explore has a radius of 144 metres and cottages are 18% wider and deeper. Arena retains its 128-metre radius.

- Hop across sinking stones in The Floor Is Lava or race over the roofs in Rooftop Run.
- Deliver four orders in Cat Café, dodge bees for six jars in Honey Heist or catch four mice in Mouse Chase.
- Collect both keys in Midnight Maze, steer through six of eight gates in River Rush or clear all ten pins in two rolls in Cat Bowling. Move sideways to set the starting point, slide Aim to change the dotted path, then press Roll. A precise pocket hit can score a strike.
- Swat the dot in Laser Pointer Chase, race two laps in Cat Kart Racing, cook two recipes in Kitchen Chaos or collect six pearls in Aquarium Adventure.
- Try Pillow Fight solo or queue against another player. Land five close-range hits. Follow clues in Cat Detective and remember four symbols in Escape Room.
- Avoid eight barriers in Minecart Madness, fly through eight hoops in Cloud Gliding or sneak past sleeping cats in Midnight Mischief.
- In Snowball Showdown and Shadow Tag, choose Play solo or Find rival. Online rivals must queue for the same game in the same server region. After a three-second countdown, score five snowball hits or lead when time runs out. In Shadow Tag, pass the shadow to your rival and stay clear until the 45-second round ends.

Midnight Maze opens in first person. Use **Cat view** or **Chase view** (V) to switch. Drag or use Z/C to look around in first person. The same switch is available during Hide and Seek, Treasure Dig, Butterfly Chase, Mouse Chase, River Rush, Whisker Atlantis and the Haunted Cat Mansion. Wins trigger confetti unless reduced motion is enabled. The result banner also shows losses.

Each new game awards 85 house points per win with a 45-second replay cooldown. Open the level button for XP, titles, rewards and 20 achievements. Each win adds 65 XP, the first win in each of the 26 games adds 60 more, and each achievement adds 60 XP. Pickups, building, journeys and collections also count. Explore levels run from 1 to 100, with cosmetic rewards starting at level 6. Progress belongs to each browser save slot and includes existing recorded progress. Arena rankings are independent.

### Explore together

Open **Explore together** in the Explore HUD. While a world event is active, the button shows its name and time remaining. All eight themes rotate on the same clock. Every 20 minutes a five-minute event opens. Each regional server shares twelve finds. If two cats reach one, only the first claim counts. The first successful contribution per round earns 80 house points and that theme’s golden relic. The frozen lake also has a personal timed skating lap. The normal weather cycle is independent of events.

- **Camp Starlight** stays open between events. Find five chests in order, add to an eight-piece lookout north of the runway (15 seconds between contributions per player), or settle beside the fire. Camp construction, treasure progress, fish standings and runway votes reset each round.
- **Social** lets you pose, wear temporary hats and download a gameplay picture. Within nine metres on the main island, at camp or in a live event, wave or send one free herb parcel per friend per round. Vote for looks at camp. Each interaction raises both cats’ local friendship score. Four hearts advance a level. Head to the fishing tunnel for the catch leaderboard.
- **Collection book** has 50 fish, 35 butterflies, 30 gems, 25 artefacts, 20 flowers, 15 creatures and 8 golden relics. The named varieties share category models. Existing fish and butterflies carry over. Try catching, digging, harvests, completing tunnel games and camp clues. Inspect the outcrop in the caves, wild blooms in the fields and the owl in the woods every two minutes. Donate copies for 5 points apiece. Visit the seven displays from the book or talk to Oona.
- **Rides** unlock at 0, 5, 10, 15, 25, 40, 60 and 80 discoveries. Use normal movement controls. Select the rowboat before entering Moonlight Lake. The airborne rides hover over the island and use the same boundaries. The miniature train is steerable. Rides automatically pause indoors and in separate scenes.
- Try the toy bench near the cottage, the climbing tree east of the woods path and the staircase in a two-storey cottage. Watch for swimming, shaking off water, rain reactions, stretching after naps, and tracks in snow.

The server keeps regional activities in memory. Run a single server process for shared progress. Restarting it clears the current round’s shared state. Collections, donations, ride choice and friendships use local save slots. Player movement and fishing results are client-reported, so these rankings are for casual play.

### Willow Village and life at home

Select **Willow** in Explore, use **Map → Visit Willow Village** or walk to the station north of the cottage. The seven shop cats walk to lunch, stroll in the evening and sleep according to the shared island clock. You can wake them gently. Talk at the storefront or approach a cat on its walk. Each cat has one errand worth 60 house points. Ask Tilly for a train to a regional tunnel entrance.

- **Explore → Home & friends → Companions · Release or swap** gives a clue for each animal. Walk close and choose **Adopt**. Select one to travel beside you. Use **Release** to return a pet to the wild, or **Swap** to exchange your travelling pet for an available one. Online, each companion is reserved by one active Explore session per regional server. Leaving releases the reservation. The saved roster remains, and a returning pet waits if another explorer is using it. Offline play is local. Past adoptions still count toward achievements. The others rest and play in the garden. Pip gathers herbs, Ember detects buried treasure, Sol extends the fragment trail, Lumi lights dark places, Pebble improves traction and Wisp reveals secret paths.
- **Stone journal** records six inscriptions. Follow Nyx and the glowing prints in the original regions. Ask Oona about the museum. Finish the crossing to unlock the starlight mantle, then switch it on or off in the journal.
- **Cat house** adds a kitchen, fireplace, animated TV, snapshot frame, aquarium, butterfly garden, spa wing, wallpaper and sea glass flooring. Select an item name or **View** for a close-up on its own floor, then **Whole house** to see everything together. Move and rotate furniture with the grid or drag the diamond. Blocked moves are rejected. The fence shifts outward to clear side rooms and glasshouse wings. Get herbs near the station, from Pip or at Maple’s bakery. Cook beside the kitchen and visit Chai. Catches recorded after this update appear in the tank and garden.
- **Willow → Life at home** controls the TV and fire. Equip a frame and take a snapshot to replace the picture. This small picture stays in the local save and is omitted from shared layouts.
- **Housewarming** hosts up to eight cats, including the host. Build a floor, host and give the six-character code to friends on the same server and region. The party uses a snapshot of the placed furniture and ends when the host leaves or disconnects. No invitation is sent automatically. Public sharing stays under **Neighbors** and is separate from code access. Visitors cannot edit a host’s save.
- Progress is per browser save slot. The village, museum and seventh island use their entrances as resume points. A party is temporary. The earlier six tunnel mini-games and five voyages remain available.

### Beyond the island

Open **Map** and scroll past the tunnels for five clues. Seek out the unusual object in each clue and interact with it to discover a new world. Discovered worlds stay available for direct travel in that save slot. Use **Back to island** or Escape to return near the entrance.

- **Pirate Paw Island** — read both pieces of the treasure map and dig up the cache.
- **Cloud Kingdom** — gather sun sparks and fly the balloon between gardens. A full circuit brings you back to the first garden.
- **Whisker Atlantis** — follow the songs to three pearls inside a permanent air bubble.
- **Haunted Cat Mansion** — help three ghost cats open a passage behind a bookcase.
- **Candyland** — spring up to a floating sweet, then search across two chocolate rivers.

Each adventure saves three milestones and awards 150 house points once per slot. These destinations have no time limit. Reloading returns you to the entrance on the main island.

### Island adventures

Open **Map** to travel near a tunnel. Walk into the arch to enter its world, then choose **Play** or **Fish**. Mini-games only run inside tunnels. **Back to island** returns you to the entrance. Saves resume outside the tunnel and keep rewards, personal bests and cooldowns. Successful timed activities have a 45-second cooldown.

| Destination | Activity | Things to look for |
| --- | --- | --- |
| Whispering Woods | Hide and seek | Greet three kittens. |
| Crystal Caves | Treasure dig | Watch the distance meter. Dig within two metres of each of two buried gems. |
| Sunflower Fields | Butterfly chase | Catch three different butterflies from five species in 60 seconds. |
| Moonlight Lake | Fishing | Choose **Fish**, watch the line and press **Reel in** as the float dips. Moon koi appear only here at night. |
| Snowpaw Mountains | Cat parkour | Hop across five slippery shelves in order. The dots mark their order. |
| Forgotten Ruins | Yarn race | Visit seven rings in order. |

- Join the same server region and start Yarn Race within the same ten-second countdown. The server checks reported positions in checkpoint order and announces one winner. Solo runs work as time trials. Online races use one running server process and client-reported movement. They are for casual play.
- A day lasts twelve minutes and each weather pattern lasts five minutes on the shared island clock. The sky button cycles through night, day and automatic time. Check the map for the current weather collectible.
- An idle cat can groom, stretch or settle on its haunches without turning away from the player’s heading. Loaf is only available on a rug inside the home. Nearby players appear as simplified cats. Press **G** or click the highlighted action to interact, for example Fish, Read, Curl up or Loaf. Nap, Curl up and Loaf each include a minute at rest, plus time to settle and get up. The countdown sits above the movement joystick. Move or use the stop button to get up early.
- After adding a roof, try the timber chalet or glasshouse wings. The Second floor includes an oak staircase along the right wall. Walk to its foot near the front of the cottage and press **G** or tap **Go upstairs**. At the back landing, press **G** or tap **Go downstairs** to return. The expanded plot gives you more placement space. Buy seeds and visit the soil behind the house to plant flowers or catnip. Harvest after two minutes. Crop timers stay in your local save.
- Open **Neighbors** to like a house and choose a preset reaction. Each visitor has one vote per house each week. Voting again changes the reaction. The top ten reset Monday at 00:00 UTC per server region. The database runs migration 004 on startup. In-memory votes and public layouts last until the server restarts.

### Discovery journal

Open **Journal** or press **J** in Explore. It tracks nine stories, six hidden eggs, stardust, the next star and the merchant’s location. Approach a find and tap its action or press **G**. The journal, story rewards and stardust belong to that save slot. Neighbors can see the garden pieces you place. Your journal remains private.

- Follow the green-eyed cat at night in Whispering Woods. Once started, the trail stays available through daylight and saves after each encounter. Dig for a chest, pick flowers, play the chimes and catch drifting lights before befriending Midnight. Look for a visitor at home at night.
- Shooting stars fall at night on a 90-second clock. Find the star in the indicated region before the timer ends. One star per window per world grants one stardust and 30 house points.
- Each of the six tunnels awards 50 house points on first discovery. Look for the golden truffle and the temple seals on the main island.
- Each region hides a patterned egg. Collect all six to unlock the hatchling nest. Each egg awards 40 house points and one stardust.
- Saffron sets up a striped canopy for two minutes and spends one minute travelling between stops. Trade stardust for garden decorations. Use **Cat house → Garden** to store or replace them for free.

## Controls, graphics and recovery

- Open **My cat & settings** to choose **Auto**, **Low**, **Medium** or **High**. Auto adjusts resolution as frame rates change. On touch devices and low-memory hardware it also caps pixel density and disables dynamic shadows. The mobile menu targets 30 frames per second. Choose High or Cinema for more detail. Low disables shadows and reduces ground detail. The graphics preset and joystick side are remembered on this device.
- Switch on **Joystick on the right** to swap the movement and action controls. Sound Effects controls footsteps, collection chimes and ambient calls. The loading percentage tracks seven startup stages through the first rendered frame.
- Explore keeps one local recovery copy per slot. Select **Restore** to return to it. Deleting a world hides its shared house and leaves a recovery copy until you reuse the slot. Avoid opening the same save in two tabs. If a conflict appears, reopen the slot to read the latest progress.
- These backups share browser storage with the main save. Clearing site data removes both. The online server still owns match rewards. Practice keeps its own local profile and recovery copy.

## Playing

- Arena matches collect on contact with automatic shared cooldowns of 12 seconds for yarn and 18 seconds for orbs. In matches, grab another pickup within four seconds to earn 5 more bonus points per step, capped at 20 per pickup. Omega doubles only the base value. The streak resets each round. Bots follow the same rules.
- Use WASD, the arrow keys or the joystick to move. Mouse look starts automatically. Press Tab to free the cursor for buttons and Tab again to resume. Opening a menu temporarily releases the pointer. Escape also releases it. If your browser requires a gesture, click the play area to capture the mouse. Drag on touchscreens. Use the mouse wheel or +/− for distance. Adjust distance and sensitivity in Settings. R recentres the view behind the cat. The camera pulls in near walls, then eases back out. Hold Shift or push the joystick to its edge to sprint. The joystick works while another finger controls the camera, hops or boops.
- Press Space to boop in the direction of the pink arrow. Press E to hop. A tap within 150 ms of landing or the end of a cooldown is buffered. The boop button counts down until it is ready.
- P purrs, M meows, and 4 cheers. Press Q to activate Omega when leading. On a small screen, tap Goals for the leaderboard and early finish option.
- A warning means a bot has committed to a pounce. Move sideways or hop clear. A successful boop earns 35 points. A friendly high-paw gives each cat 15 points.
- The spawn area and bounce pads are clear of mines and sweepers. Later rounds have at most 24 mines and four sweepers. After a hazard hit, players and bots have 0.95 seconds to recover before another hazard can hit them.

## Match rules

Seven medium bots share the arena with the players. The room decides online pickups, boops, hazards, round changes, eliminations, and rewards. Everyone plays three rounds with a cumulative score. In public matches and practice, a positive first-place score clears the level and earns 850 extra points. Ties at the top share the win. A bot can win. Finishing early requires every active human to complete their goals and opt in.

Three boops in one round eliminate a player. Ten seconds idle triggers a ten-second freeze and a 150-point deduction from score and wallet, both floored at zero. Outside private games, three freezes in a round, quitting mid-match, or exceeding the disconnect grace period cost one level, down to level 1.

## Saves and deployment

For a Supabase session pooler use port 5432 with a dedicated login whose search path contains only the private game schema. The login needs permission to create and update its own tables there. The server checks the pooler hostname and certificate using [Supabase Root 2021 CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) in `src/db/supabase-root-2021.crt`. This is a public CA certificate. Check [Supabase SSL settings](https://supabase.com/docs/guides/platform/ssl-enforcement) before certificate rotation. You can specify a replacement CA file with `sslrootcert` in the database URL. Render supplies the external HTTPS URL at startup for `PUBLIC_ORIGIN`.

- Guest profiles follow the browser’s session cookie. Reconnect within 15 seconds by default to resume an active online match. A room only exists while its server process is running. Saved levels, wallet balances, knockouts, artifact unlocks and settings persist across restarts. A server restart ends the live match without a quit penalty.
- Local development without a database stores profiles in `.data/arena.json`. Keep this folder private and use one server process. Automated tests use isolated data. Static practice uses separate browser storage.
- Deploy the root as one Node web service with `npm ci` and `npm start`. Set `NODE_ENV=production`, a stable random `SESSION_SECRET`, `DATABASE_URL` for PostgreSQL, and `PUBLIC_ORIGIN` to the HTTPS origin. The included Render configuration uses `/api/health`. The schema initializes at startup. Keep the secret stable so guest sessions remain valid. Keep real credentials out of Git.
- Publish the frontend and server together. Premium payments remain disabled until verified payment processing is configured.

## Scenic walks and battle arenas

Open the Explore map and choose a scenic walk. Walk straight ahead from Sky bridge to cross the suspension bridge, or start at Ravine to pass underneath. Follow the path through Lake falls to find another entrance to the Lantern Deep. Saved positions distinguish the bridge from the valley floor.

Each match draws three different venues from Sakura Sanctuary, Neon Rooftops, Royal Cat Courtyard, Tropical Paw Paradise and Moonlight Coliseum. The room shares its venue order with players and spectators. Practice uses the same rules. Floor patterns, landmarks and pads vary while pickup, spawn and hazard clearances stay consistent. Ponds and surf in battle arenas are decorative.

The renderer builds terrain maps locally. Low quality uses smaller maps and fewer atmospheric effects. The scenery reuses the bundled model packs. Cloud backups use migration 006.
