import { pgTable, serial, text, timestamp, integer, date, unique, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { charactersTable } from "./characters";

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  time: text("time").notNull(),
  characterId: integer("character_id").references(() => charactersTable.id).notNull(),
  clientName: text("client_name").notNull(),
  clientPhone: text("client_phone").notNull(),
  clientEmail: text("client_email").notNull(),
  clientAddress: text("client_address").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  unique("unique_date_time").on(table.date, table.time),
  check("bookings_status_check", sql`${table.status} IN ('pending', 'confirmed', 'rejected')`),
]);

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true });
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
