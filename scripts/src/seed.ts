import { db, charactersTable, availabilityRulesTable } from "@workspace/db";

const characters = [
  {
    name: "Pelytė Minė",
    description: "Linksma ir žaisminga pelytė, mėgstanti šokti ir dainuoti. Puikiai tinka mažiems vaikams nuo 2 metų.",
    photoUrls: [] as string[],
  },
  {
    name: "Meškiukas Pūkuotukas",
    description: "Švelnus ir draugiškas meškiukas, kuris myli medų ir apkabinimus. Idealus gimtadienio svečias.",
    photoUrls: [] as string[],
  },
  {
    name: "Fėja Žvaigždutė",
    description: "Nuostabi fėja su spindulinga suknele ir burtų lazdele. Atlieka magijos triukus ir pasakoja pasakas.",
    photoUrls: [] as string[],
  },
  {
    name: "Piratų Kapitonas",
    description: "Drąsus ir nuotaikingas piratų kapitonas. Organizuoja lobių paieškas ir nuotykių žaidimus.",
    photoUrls: [] as string[],
  },
  {
    name: "Princesė Lėlytė",
    description: "Elegantiška princesė su tiara ir puošnia suknele. Moko šokių ir etiketės, organizuoja arbatėlę.",
    photoUrls: [] as string[],
  },
  {
    name: "Robotukas Zipas",
    description: "Futuristinis robotas su šviečiančiais elementais. Organizuoja mokslinius eksperimentus ir technologijų žaidimus.",
    photoUrls: [] as string[],
  },
];

const AVAILABLE_TIMES = [
  "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00",
];

async function seed() {
  console.log("Seeding characters...");

  const existingCharacters = await db.select().from(charactersTable);
  if (existingCharacters.length > 0) {
    console.log(`Found ${existingCharacters.length} existing characters, skipping character seed.`);
  } else {
    for (const character of characters) {
      const [inserted] = await db.insert(charactersTable).values(character).returning();
      console.log(`  Created: ${inserted.name} (id=${inserted.id})`);
    }
    console.log("Character seeding complete!");
    console.log("Note: Upload character photos via /api/storage/uploads/request-url,");
    console.log("then update each character via PUT /api/characters/:id with photoUrls.");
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
