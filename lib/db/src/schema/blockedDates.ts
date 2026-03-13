import { pgTable, serial, date, text } from "drizzle-orm/pg-core";

export const blockedDatesTable = pgTable("blocked_dates", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  reason: text("reason"),
});

export type BlockedDate = typeof blockedDatesTable.$inferSelect;
