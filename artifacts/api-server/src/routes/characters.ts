import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, charactersTable } from "@workspace/db";
import { CreateCharacterBody, GetCharacterParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/characters", async (_req, res) => {
  try {
    const characters = await db.select().from(charactersTable).orderBy(charactersTable.name);
    res.json(
      characters.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        photoUrls: c.photoUrls,
        createdAt: c.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/characters/:id", async (req, res) => {
  try {
    const { id } = GetCharacterParams.parse(req.params);
    const [character] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, id));

    if (!character) {
      res.status(404).json({ message: "Character not found" });
      return;
    }

    res.json({
      id: character.id,
      name: character.name,
      description: character.description,
      photoUrls: character.photoUrls,
      createdAt: character.createdAt.toISOString(),
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/characters", async (req, res) => {
  try {
    const body = CreateCharacterBody.parse(req.body);
    const [character] = await db
      .insert(charactersTable)
      .values({
        name: body.name,
        description: body.description,
        photoUrls: body.photoUrls || [],
      })
      .returning();

    res.status(201).json({
      id: character.id,
      name: character.name,
      description: character.description,
      photoUrls: character.photoUrls,
      createdAt: character.createdAt.toISOString(),
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
