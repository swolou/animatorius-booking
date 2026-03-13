import { Router, type IRouter } from "express";
import { eq, and, sql, desc } from "drizzle-orm";
import { db, bookingsTable, charactersTable, availabilityRulesTable, blockedDatesTable } from "@workspace/db";
import nodemailer from "nodemailer";

interface BookingInput {
  date: string;
  time: string;
  characterId: number;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
}

function parseBookingBody(body: Record<string, unknown>): BookingInput | null {
  if (
    typeof body.date !== "string" ||
    typeof body.time !== "string" ||
    typeof body.characterId !== "number" ||
    typeof body.clientName !== "string" ||
    typeof body.clientPhone !== "string" ||
    typeof body.clientEmail !== "string" ||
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
    clientEmail: body.clientEmail,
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

    const blocked = await db
      .select({ id: blockedDatesTable.id })
      .from(blockedDatesTable)
      .where(eq(blockedDatesTable.date, dateParam))
      .limit(1);
    if (blocked.length > 0) {
      res.json([]);
      return;
    }

    const availableTimes = await getAvailableTimesForDate(dateParam);

    const activeConditions = [
      eq(bookingsTable.date, dateParam),
      sql`${bookingsTable.status} != 'rejected'`,
    ];
    if (characterIdParam) {
      activeConditions.push(eq(bookingsTable.characterId, Number(characterIdParam)));
    }

    const existingBookings = await db
      .select()
      .from(bookingsTable)
      .where(and(...activeConditions));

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
      res.status(400).json({ message: "Privalomi laukai: date, time, characterId, clientName, clientPhone, clientEmail, clientAddress" });
      return;
    }
    const { date, time, characterId, clientName, clientPhone, clientEmail, clientAddress } = bookingInput;

    if (!clientEmail.trim().includes("@")) {
      res.status(400).json({ message: "Neteisingas el. pašto adresas" });
      return;
    }

    if (clientAddress.trim().length < 5) {
      res.status(400).json({ message: "Adresas per trumpas (min. 5 simboliai)" });
      return;
    }

    const [blockedEntry] = await db
      .select({ id: blockedDatesTable.id })
      .from(blockedDatesTable)
      .where(eq(blockedDatesTable.date, date))
      .limit(1);
    if (blockedEntry) {
      res.status(400).json({ message: "Ši diena yra užblokuota ir registracija negalima" });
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
      .where(and(
        eq(bookingsTable.date, date),
        eq(bookingsTable.time, time),
        sql`${bookingsTable.status} != 'rejected'`
      ));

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

    await db
      .delete(bookingsTable)
      .where(and(
        eq(bookingsTable.date, date),
        eq(bookingsTable.time, time),
        eq(bookingsTable.status, "rejected")
      ));

    const [booking] = await db
      .insert(bookingsTable)
      .values({
        date,
        time,
        characterId: Number(characterId),
        clientName,
        clientPhone,
        clientEmail: clientEmail.trim(),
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
      status: booking.status,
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
    const status = req.query.status as string | undefined;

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
        status: bookingsTable.status,
        createdAt: bookingsTable.createdAt,
      })
      .from(bookingsTable)
      .innerJoin(charactersTable, eq(bookingsTable.characterId, charactersTable.id));

    const conditions = [];
    if (date) {
      conditions.push(eq(bookingsTable.date, date));
    }
    if (status && ["pending", "confirmed", "rejected"].includes(status)) {
      conditions.push(eq(bookingsTable.status, status));
    }
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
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
          sql`${bookingsTable.date} < ${endDate}`,
          sql`${bookingsTable.status} != 'rejected'`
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

    const blockedInMonth = await db
      .select({ date: blockedDatesTable.date })
      .from(blockedDatesTable)
      .where(
        and(
          sql`${blockedDatesTable.date} >= ${startDate}`,
          sql`${blockedDatesTable.date} < ${endDate}`
        )
      );
    const blockedSet = new Set(blockedInMonth.map((b) => b.date));

    const mapped = results.map((r) => {
      const d = new Date(r.date);
      const dow = d.getUTCDay();
      const drizzleDow = dow === 0 ? 7 : dow;
      const total = slotsPerDow.get(drizzleDow) || 0;
      return {
        date: r.date,
        totalSlots: blockedSet.has(r.date) ? 0 : total,
        bookedSlots: blockedSet.has(r.date) ? 0 : r.bookedSlots,
        blocked: blockedSet.has(r.date),
      };
    });

    for (const bd of blockedInMonth) {
      if (!results.find((r) => r.date === bd.date)) {
        const d = new Date(bd.date);
        const dow = d.getUTCDay();
        const drizzleDow = dow === 0 ? 7 : dow;
        const total = slotsPerDow.get(drizzleDow) || 0;
        mapped.push({ date: bd.date, totalSlots: 0, bookedSlots: 0, blocked: true });
      }
    }

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

function formatDateLt(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}

async function sendBookingEmail(
  clientEmail: string,
  status: "confirmed" | "rejected",
  booking: { date: string; time: string; clientName: string; characterName: string }
) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || smtpUser;

  if (!smtpHost || !smtpUser || !smtpPass) {
    console.log(`[EMAIL] SMTP not configured, skipping email to ${clientEmail}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort) || 587,
    secure: Number(smtpPort) === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const dateFormatted = formatDateLt(booking.date);

  const subject = status === "confirmed"
    ? `Registracija patvirtinta — ${dateFormatted}`
    : `Registracija atmesta — ${dateFormatted}`;

  const html = status === "confirmed"
    ? `<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto">
        <h2 style="color:#10B981">Jūsų registracija patvirtinta!</h2>
        <p>Sveiki, ${booking.clientName}!</p>
        <p>Džiaugiamės pranešdami, kad jūsų registracija patvirtinta.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:8px;color:#6B7280">Personažas:</td><td style="padding:8px;font-weight:bold">${booking.characterName}</td></tr>
          <tr><td style="padding:8px;color:#6B7280">Data:</td><td style="padding:8px;font-weight:bold">${dateFormatted}</td></tr>
          <tr><td style="padding:8px;color:#6B7280">Laikas:</td><td style="padding:8px;font-weight:bold">${booking.time}</td></tr>
        </table>
        <p>Iki susitikimo!</p>
      </div>`
    : `<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto">
        <h2 style="color:#EF4444">Registracija atmesta</h2>
        <p>Sveiki, ${booking.clientName}!</p>
        <p>Deja, jūsų registracija buvo atmesta.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:8px;color:#6B7280">Personažas:</td><td style="padding:8px;font-weight:bold">${booking.characterName}</td></tr>
          <tr><td style="padding:8px;color:#6B7280">Data:</td><td style="padding:8px;font-weight:bold">${dateFormatted}</td></tr>
          <tr><td style="padding:8px;color:#6B7280">Laikas:</td><td style="padding:8px;font-weight:bold">${booking.time}</td></tr>
        </table>
        <p>Prašome susisiekti su mumis dėl alternatyvių datų.</p>
      </div>`;

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: clientEmail,
      subject,
      html,
    });
    console.log(`[EMAIL] Sent ${status} email to ${clientEmail}`);
  } catch (err) {
    console.error(`[EMAIL] Failed to send email to ${clientEmail}:`, err);
  }
}

async function updateBookingStatus(bookingId: number, newStatus: "confirmed" | "rejected") {
  const [booking] = await db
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
      status: bookingsTable.status,
      createdAt: bookingsTable.createdAt,
    })
    .from(bookingsTable)
    .innerJoin(charactersTable, eq(bookingsTable.characterId, charactersTable.id))
    .where(eq(bookingsTable.id, bookingId));

  if (!booking) return null;

  await db
    .update(bookingsTable)
    .set({ status: newStatus })
    .where(eq(bookingsTable.id, bookingId));

  if (booking.clientEmail) {
    sendBookingEmail(booking.clientEmail, newStatus, {
      date: booking.date!,
      time: booking.time,
      clientName: booking.clientName,
      characterName: booking.characterName,
    }).catch(() => {});
  }

  return {
    ...booking,
    status: newStatus,
    createdAt: booking.createdAt.toISOString(),
  };
}

router.patch("/bookings/:id/confirm", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ message: "Invalid booking ID" });
      return;
    }
    const result = await updateBookingStatus(id, "confirmed");
    if (!result) {
      res.status(404).json({ message: "Registracija nerasta" });
      return;
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.patch("/bookings/:id/reject", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ message: "Invalid booking ID" });
      return;
    }
    const result = await updateBookingStatus(id, "rejected");
    if (!result) {
      res.status(404).json({ message: "Registracija nerasta" });
      return;
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/bookings/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ message: "Neteisingas užsakymo ID" });
      return;
    }
    const existing = await db
      .select({ id: bookingsTable.id })
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .limit(1);
    if (existing.length === 0) {
      res.status(404).json({ message: "Registracija nerasta" });
      return;
    }
    await db.delete(bookingsTable).where(eq(bookingsTable.id, id));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/blocked-dates", async (req, res) => {
  try {
    const year = req.query.year as string;
    const month = req.query.month as string;

    let conditions;
    if (year && month) {
      const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
      const endMonth = Number(month) === 12 ? 1 : Number(month) + 1;
      const endYear = Number(month) === 12 ? Number(year) + 1 : Number(year);
      const endDate = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
      conditions = and(
        sql`${blockedDatesTable.date} >= ${startDate}`,
        sql`${blockedDatesTable.date} < ${endDate}`
      );
    }

    const results = await db
      .select()
      .from(blockedDatesTable)
      .where(conditions);

    res.json(results.map((r) => ({ date: r.date, reason: r.reason })));
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/blocked-dates", async (req, res) => {
  try {
    const { date, reason } = req.body;
    if (!date || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ message: "Privalomas laukas: date (YYYY-MM-DD)" });
      return;
    }

    const existing = await db
      .select({ id: blockedDatesTable.id })
      .from(blockedDatesTable)
      .where(eq(blockedDatesTable.date, date))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ message: "Ši diena jau užblokuota" });
      return;
    }

    const [inserted] = await db
      .insert(blockedDatesTable)
      .values({ date, reason: reason || null })
      .returning();

    res.status(201).json({ date: inserted.date, reason: inserted.reason });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/blocked-dates/:date", async (req, res) => {
  try {
    const dateParam = req.params.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      res.status(400).json({ message: "Neteisingas datos formatas" });
      return;
    }

    const existing = await db
      .select({ id: blockedDatesTable.id })
      .from(blockedDatesTable)
      .where(eq(blockedDatesTable.date, dateParam))
      .limit(1);
    if (existing.length === 0) {
      res.status(404).json({ message: "Ši diena neužblokuota" });
      return;
    }

    await db.delete(blockedDatesTable).where(eq(blockedDatesTable.date, dateParam));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
