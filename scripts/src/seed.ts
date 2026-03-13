import { db, charactersTable, availabilityRulesTable } from "@workspace/db";
import { Storage } from "@google-cloud/storage";
import * as fs from "fs";
import * as path from "path";

const BUCKET_ID = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID || "";
const PRIVATE_DIR = process.env.PRIVATE_OBJECT_DIR || "";

const characterImageMap: Record<string, string> = {
  "Pelytė Minė": "mouse.png",
  "Fėja Žvaigždutė": "fairy.png",
  "Piratų Kapitonas": "pirate.png",
  "Princesė Lėlytė": "princess.png",
  "Robotukas Zipas": "robot.png",
};

const characters = [
  {
    name: "Pelytė Minė",
    description: "Linksma ir žaisminga pelytė, mėgstanti šokti ir dainuoti. Puikiai tinka mažiems vaikams nuo 2 metų.",
  },
  {
    name: "Meškiukas Pūkuotukas",
    description: "Švelnus ir draugiškas meškiukas, kuris myli medų ir apkabinimus. Idealus gimtadienio svečias.",
  },
  {
    name: "Fėja Žvaigždutė",
    description: "Nuostabi fėja su spindulinga suknele ir burtų lazdele. Atlieka magijos triukus ir pasakoja pasakas.",
  },
  {
    name: "Piratų Kapitonas",
    description: "Drąsus ir nuotaikingas piratų kapitonas. Organizuoja lobių paieškas ir nuotykių žaidimus.",
  },
  {
    name: "Princesė Lėlytė",
    description: "Elegantiška princesė su tiara ir puošnia suknele. Moko šokių ir etiketės, organizuoja arbatėlę.",
  },
  {
    name: "Robotukas Zipas",
    description: "Futuristinis robotas su šviečiančiais elementais. Organizuoja mokslinius eksperimentus ir technologijų žaidimus.",
  },
];

const AVAILABLE_TIMES = [
  "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00",
];

async function uploadCharacterImage(imageName: string): Promise<string | null> {
  const imagePath = path.resolve(__dirname, "../../attached_assets/characters", imageName);
  if (!fs.existsSync(imagePath)) {
    console.log(`    Image not found: ${imagePath}`);
    return null;
  }

  if (!BUCKET_ID || !PRIVATE_DIR) {
    console.log("    Object storage not configured, skipping image upload");
    return null;
  }

  const storage = new Storage();
  const bucket = storage.bucket(BUCKET_ID);
  const objectName = `uploads/characters/${imageName}`;
  const fullPath = PRIVATE_DIR.endsWith("/")
    ? `${PRIVATE_DIR}${objectName}`
    : `${PRIVATE_DIR}/${objectName}`;

  const parts = fullPath.startsWith("/") ? fullPath.slice(1) : fullPath;
  const bucketPrefix = `${BUCKET_ID}/`;
  const gcsObjectName = parts.startsWith(bucketPrefix)
    ? parts.slice(bucketPrefix.length)
    : parts;

  await bucket.upload(imagePath, {
    destination: gcsObjectName,
    contentType: "image/png",
  });

  return `/api/storage/objects/uploads/characters/${imageName}`;
}

async function seed() {
  console.log("Seeding characters...");

  const existingCharacters = await db.select().from(charactersTable);
  if (existingCharacters.length > 0) {
    console.log(`Found ${existingCharacters.length} existing characters, skipping character seed.`);
  } else {
    for (const character of characters) {
      const imageName = characterImageMap[character.name];
      let photoUrls: string[] = [];

      if (imageName) {
        console.log(`  Uploading image for ${character.name}...`);
        const url = await uploadCharacterImage(imageName);
        if (url) {
          photoUrls = [url];
        }
      }

      const [inserted] = await db.insert(charactersTable).values({
        ...character,
        photoUrls,
      }).returning();
      console.log(`  Created: ${inserted.name} (id=${inserted.id}, photos=${inserted.photoUrls.length})`);
    }
    console.log("Character seeding complete!");
  }

  console.log("\nSeeding availability rules...");
  const existingRules = await db.select().from(availabilityRulesTable);
  if (existingRules.length > 0) {
    console.log(`Found ${existingRules.length} existing rules, skipping availability seed.`);
  } else {
    for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek++) {
      for (const time of AVAILABLE_TIMES) {
        await db.insert(availabilityRulesTable).values({
          dayOfWeek,
          time,
          isAvailable: true,
        });
      }
    }
    console.log("  Created default availability (Mon-Sun, 09:00-18:00)");
  }

  console.log("\nSeeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
