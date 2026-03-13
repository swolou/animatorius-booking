import { db, charactersTable } from "@workspace/db";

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

async function seed() {
  console.log("Seeding characters...");

  const existing = await db.select().from(charactersTable);
  if (existing.length > 0) {
    console.log(`Found ${existing.length} existing characters, skipping seed.`);
    console.log("To re-seed, delete all characters first.");
    process.exit(0);
  }

  for (const character of characters) {
    const [inserted] = await db.insert(charactersTable).values(character).returning();
    console.log(`  Created: ${inserted.name} (id=${inserted.id})`);
  }

  console.log("\nSeeding complete!");
  console.log("Note: Character photos should be uploaded separately via the /api/storage/uploads/request-url endpoint");
  console.log("and then updated on each character via PUT /api/characters/:id with photoUrls.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
