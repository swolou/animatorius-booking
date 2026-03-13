import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, charactersTable } from "@workspace/db";
import { CreateCharacterBody, GetCharacterParams, UpdateCharacterBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatCharacter(c: typeof charactersTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    photoUrls: c.photoUrls,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/characters", async (_req, res) => {
  try {
    const characters = await db.select().from(charactersTable).orderBy(charactersTable.name);
    res.json(characters.map(formatCharacter));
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

    res.json(formatCharacter(character));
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

    res.status(201).json(formatCharacter(character));
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/characters/:id", async (req, res) => {
  try {
    const { id } = GetCharacterParams.parse(req.params);
    const body = UpdateCharacterBody.parse(req.body);

    const [existing] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, id));

    if (!existing) {
      res.status(404).json({ message: "Character not found" });
      return;
    }

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.photoUrls !== undefined) updateData.photoUrls = body.photoUrls;

    const [updated] = await db
      .update(charactersTable)
      .set(updateData)
      .where(eq(charactersTable.id, id))
      .returning();

    res.json(formatCharacter(updated));
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/characters/:id", async (req, res) => {
  try {
    const { id } = GetCharacterParams.parse(req.params);

    const [existing] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, id));

    if (!existing) {
      res.status(404).json({ message: "Character not found" });
      return;
    }

    await db.delete(charactersTable).where(eq(charactersTable.id, id));
    res.status(204).send();
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as Record<string, unknown>).code === "23503") {
      res.status(409).json({ message: "Cannot delete character with existing bookings" });
      return;
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
