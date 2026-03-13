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

function isValidationError(error: unknown): boolean {
  return error instanceof Error && error.constructor.name === "ZodError";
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
    const parsed = GetCharacterParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid character ID" });
      return;
    }
    const [character] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, parsed.data.id));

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
    const parsed = CreateCharacterBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid request body" });
      return;
    }
    const [character] = await db
      .insert(charactersTable)
      .values({
        name: parsed.data.name,
        description: parsed.data.description,
        photoUrls: parsed.data.photoUrls || [],
      })
      .returning();

    res.status(201).json(formatCharacter(character));
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/characters/:id", async (req, res) => {
  try {
    const paramsParsed = GetCharacterParams.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({ message: "Invalid character ID" });
      return;
    }
    const bodyParsed = UpdateCharacterBody.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({ message: "Invalid request body" });
      return;
    }

    const id = paramsParsed.data.id;
    const body = bodyParsed.data;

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
    const parsed = GetCharacterParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid character ID" });
      return;
    }

    const [existing] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, parsed.data.id));

    if (!existing) {
      res.status(404).json({ message: "Character not found" });
      return;
    }

    await db.delete(charactersTable).where(eq(charactersTable.id, parsed.data.id));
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
