import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, bookingsTable, charactersTable, availabilityRulesTable } from "@workspace/db";

interface BookingInput {
  date: string;
  time: string;
  characterId: number;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  clientAddress: string;
}

function parseBookingBody(body: Record<string, unknown>): BookingInput | null {
  if (
    typeof body.date !== "string" ||
    typeof body.time !== "string" ||
    typeof body.characterId !== "number" ||
    typeof body.clientName !== "string" ||
    typeof body.clientPhone !== "string" ||
    typeof body.clientAddress !== "string"
  ) {
    return null;
  }
  return {
    date: body.date,
    time: body.time,
    characterId: body.characterId,
    clientName: body.clientName,
    clientPhone: body.clientPhone,
    clientEmail: typeof body.clientEmail === "string" ? body.clientEmail : undefined,
    clientAddress: body.clientAddress,
  };
}

async function getAvailableTimesForDate(dateStr: string): Promise<string[]> {
  const date = new Date(dateStr);
  const dayOfWeek = date.getUTCDay();
  const drizzleDow = dayOfWeek === 0 ? 7 : dayOfWeek;

  const rules = await db
    .select()
    .from(availabilityRulesTable)
    .where(
      and(
        eq(availabilityRulesTable.dayOfWeek, drizzleDow),
        eq(availabilityRulesTable.isAvailable, true)
      )
    )
    .orderBy(availabilityRulesTable.time);

  return rules.map((r) => r.time);
}

const router: IRouter = Router();

router.get("/available-slots", async (req, res) => {
  try {
    const dateParam = req.query.date as string;
    const characterIdParam = req.query.characterId as string | undefined;
    if (!dateParam) {
      res.status(400).json({ message: "date parameter is required" });
      return;
    }

    const availableTimes = await getAvailableTimesForDate(dateParam);

    let condition = eq(bookingsTable.date, dateParam);
    if (characterIdParam) {
      condition = and(condition, eq(bookingsTable.characterId, Number(characterIdParam)))!;
    }

    const existingBookings = await db
      .select()
      .from(bookingsTable)
      .where(condition);

    const bookedTimes = new Set(existingBookings.map((b) => b.time));

    const slots = availableTimes.map((time) => ({
      time,
      available: !bookedTimes.has(time),
      bookingId: existingBookings.find((b) => b.time === time)?.id ?? null,
    }));

    res.json(slots);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/bookings", async (req, res) => {
  try {
    const bookingInput = parseBookingBody(req.body);
    if (!bookingInput) {
      res.status(400).json({ message: "Privalomi laukai: date, time, characterId, clientName, clientPhone, clientAddress" });
      return;
    }
    const { date, time, characterId, clientName, clientPhone, clientEmail, clientAddress } = bookingInput;

    if (clientAddress.trim().length < 5) {
      res.status(400).json({ message: "Adresas per trumpas (min. 5 simboliai)" });
      return;
    }

    const availableTimes = await getAvailableTimesForDate(date);
    if (!availableTimes.includes(time)) {
      res.status(400).json({ message: "Netinkamas laiko tarpsnis" });
      return;
    }

    const [existingBooking] = await db
      .select()
      .from(bookingsTable)
      .where(and(eq(bookingsTable.date, date), eq(bookingsTable.time, time)));

    if (existingBooking) {
      res.status(409).json({ message: "Šis laikas jau užimtas" });
      return;
    }

    const [character] = await db
      .select()
      .from(charactersTable)
      .where(eq(charactersTable.id, Number(characterId)));

    if (!character) {
      res.status(404).json({ message: "Personažas nerastas" });
      return;
    }

    const [booking] = await db
      .insert(bookingsTable)
      .values({
        date,
        time,
        characterId: Number(characterId),
        clientName,
        clientPhone,
        clientEmail: clientEmail || null,
        clientAddress,
      })
      .returning();

    res.status(201).json({
      id: booking.id,
      date: booking.date,
      time: booking.time,
      characterId: booking.characterId,
      characterName: character.name,
      clientName: booking.clientName,
      clientPhone: booking.clientPhone,
      clientEmail: booking.clientEmail,
      clientAddress: booking.clientAddress,
      createdAt: booking.createdAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as Record<string, unknown>).code === "23505") {
      res.status(409).json({ message: "Šis laikas jau užimtas" });
      return;
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/bookings", async (req, res) => {
  try {
    const date = req.query.date as string | undefined;

    let query = db
      .select({
        id: bookingsTable.id,
        date: bookingsTable.date,
        time: bookingsTable.time,
        characterId: bookingsTable.characterId,
        characterName: charactersTable.name,
        clientName: bookingsTable.clientName,
        clientPhone: bookingsTable.clientPhone,
        clientEmail: bookingsTable.clientEmail,
        clientAddress: bookingsTable.clientAddress,
        createdAt: bookingsTable.createdAt,
      })
      .from(bookingsTable)
      .innerJoin(charactersTable, eq(bookingsTable.characterId, charactersTable.id));

    if (date) {
      query = query.where(eq(bookingsTable.date, date)) as typeof query;
    }

    const bookings = await query;

    res.json(
      bookings.map((b) => ({
        ...b,
        createdAt: b.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/booked-dates", async (req, res) => {
  try {
    const year = req.query.year as string;
    const month = req.query.month as string;

    if (!year || !month) {
      res.status(400).json({ message: "year and month parameters are required" });
      return;
    }

    const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const endMonth = Number(month) === 12 ? 1 : Number(month) + 1;
    const endYear = Number(month) === 12 ? Number(year) + 1 : Number(year);
    const endDate = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;

    const results = await db
      .select({
        date: bookingsTable.date,
        bookedSlots: sql<number>`count(*)::int`,
      })
      .from(bookingsTable)
      .where(
        and(
          sql`${bookingsTable.date} >= ${startDate}`,
          sql`${bookingsTable.date} < ${endDate}`
        )
      )
      .groupBy(bookingsTable.date);

    const slotsPerDow = new Map<number, number>();
    const allRules = await db
      .select()
      .from(availabilityRulesTable)
      .where(eq(availabilityRulesTable.isAvailable, true));
    for (const rule of allRules) {
      slotsPerDow.set(rule.dayOfWeek, (slotsPerDow.get(rule.dayOfWeek) || 0) + 1);
    }

    res.json(
      results.map((r) => {
        const d = new Date(r.date);
        const dow = d.getUTCDay();
        const drizzleDow = dow === 0 ? 7 : dow;
        return {
          date: r.date,
          totalSlots: slotsPerDow.get(drizzleDow) || 0,
          bookedSlots: r.bookedSlots,
        };
      })
    );
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
