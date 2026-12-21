import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_FILES = [
  'public/js/commons-life.js',
  'public/js/horizon-rules.js',
  'public/js/horizon-worlds.js',
  'public/js/horizon.js',
  'public/js/memorial.js',
  'public/js/relief-map.js',
  'public/js/vault.js',
  'public/js/account.js', 'public/js/cloud-sync.js', 'src/account.js',
  'public/vendor/three.min.js', 'public/vendor/utility.css', 'public/vendor/tailwind-LICENSE.txt',
  'src/db/migrations/007_google.sql',
  'public/horizon.css',
  'src/gatherings.js',
  'src/vault.js',
  'src/db/migrations/006_cloud.sql',

  'src/commons.js',
  'public/js/cinema.js',
  'public/js/commons.js',
  'public/js/district-rules.js',
  'public/js/parks.js',
  'public/js/purrington.js',
  'src/outings.js',
  'public/js/trails.js',
  'public/js/trail-rules.js',
  'public/js/trail-stories.js',
  'public/js/trail-rides.js',
  'public/phone.css',
  'public/js/immersion-rules.js',
  'public/js/pawphone.js',
  'public/js/seasons.js',
  'public/js/rooftops.js',
  'public/js/orchard.js',
  'public/js/crossing.js',
  'public/js/crossing-world.js',
  'public/js/crossing-rules.js',
  'src/crossing.js',
  'public/js/wilds.js',
  'public/js/wild-rules.js',
  'public/js/reverie.js',
  'public/js/instincts.js',
  'public/models/cottage.glb',
  'public/js/solids.js',
  'public/js/scenery-physics.js',
  'public/js/chase-camera.js',
  'public/models/treasures.glb',
  'package.json',
  'package-lock.json',
  '.env.example',
  'render.yaml',
  'README.md',
  'backups/eden_s_purr_original_backup.html',
  'scripts/backup-original.mjs',
  'scripts/verify-project-files.mjs',
  'src/config/catalog.js',
  'src/db/database.js',
  'src/db/supabase-root-2021.crt',
  'src/db/migrate.js',
  'src/db/migrations/001_initial_schema.sql',
  'src/middleware/security.js',
  'src/multiplayer/RoomManager.js',
  'src/services/paymentService.js',
  'src/server.js',
  'src/festival.js',
  'src/arcade.js',
  'src/friends.js',
  'src/town.js',
  'src/square.js',
  'public/models/LICENSE.txt',
  'public/models/journeys.glb',
  'public/models/sources.json',
  'public/models/town.glb',
  'public/models/woodland.glb',
  'public/js/world-models.js',
  'public/vendor/meshopt.js',
  'public/vendor/meshopt-LICENSE.md',
  'public/maine-coon.glb',
  'public/maine-coon-LICENSE.txt',
  'public/vendor/GLTFLoader.js',
  'public/vendor/three-LICENSE.txt',
  'public/js/maine-coon.js',
  'public/js/maine-coats.js',
  'public/twilight.css',
  'public/js/navigation.js',
  'public/js/square.js',
  'public/js/guardians.js',
  'public/js/guardian-rules.js',
  'src/exchange.js',
  'src/db/migrations/005_exchange.sql',
  'public/js/haven-rules.js',
  'public/js/haven.js',
  'public/js/hollows.js',
  'public/js/explore-rank.js',
  'public/js/arcade.js',
  'public/js/festival.js',
  'public/js/festival-rules.js',
  'public/js/festival-art.js',
  'src/db/migrations/002_career.sql',
  'src/db/migrations/003_houses.sql',
  'public/index.html',
  'public/club.css',
  'public/explore.css',
  'public/js/explore.js',
  'public/js/expedition.js',
  'public/js/creatures.js',
  'public/js/friendship.js',
  'public/js/showroom.js',
  'public/js/venues.js',
  'public/js/highlands.js',
  'public/js/finishes.js',
  'public/js/relief.js',
  'public/js/afterglow.js',
  'public/js/flight.js',
  'public/js/circle.js',
  'public/js/night-games.js',
  'public/js/studio.js',
  'public/js/town-rules.js',
  'public/js/town.js',
  'public/js/bellflower.js',
  'public/js/valley.js',
  'public/js/tunnel-world.js',
  'public/js/voyages.js',
  'public/js/life-rules.js',
  'public/js/willow-art.js',
  'public/js/willow.js',
  'public/js/cat-actions.js',
  'public/js/discoveries.js',
  'public/js/discovery-rules.js',
  'public/js/island-rules.js',
  'src/db/migrations/004_garden.sql',
  'public/js/island-art.js',
  'public/js/career.js',
  'public/js/club.js',
  'public/js/podium.js',
  'public/js/multiplayer-bridge.js',
  'public/js/bot-arena.js',
  'public/js/match-rules.js',
  'public/js/arena-input.js',
  'tests/match-flow.test.mjs',
  'tests/bot-arena.test.mjs',
  'tests/security-and-multiplayer.test.mjs'
];

let missingCount = 0;

console.log("=== EDEN'S PURR — WINDOWS PROJECT FILE VERIFIER ===");

for (const relPath of REQUIRED_FILES) {
  const fullPath = path.resolve(process.cwd(), relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`[MISSING] ${relPath}`);
    missingCount++;
    continue;
  }
  const content = fs.readFileSync(fullPath, 'utf8').trim();
  if (content.length === 0) {
    console.error(`[EMPTY FILE] ${relPath}`);
    missingCount++;
    continue;
  }
  console.log(`[OK] ${relPath} (${content.length} chars)`);
}

if (missingCount > 0) {
  console.error(`\n[RESULT] ${missingCount} required file(s) are missing or empty.`);
  process.exit(1);
} else {
  console.log(`\n[RESULT] All ${REQUIRED_FILES.length} required project files exist and are non-empty!`);
}
