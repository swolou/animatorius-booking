import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const availabilityRulesTable = pgTable("availability_rules", {
  id: serial("id").primaryKey(),
  dayOfWeek: integer("day_of_week").notNull(),
  time: text("time").notNull(),
  isAvailable: boolean("is_available").notNull().default(true),
});

export const insertAvailabilityRuleSchema = createInsertSchema(availabilityRulesTable).omit({ id: true });
export type InsertAvailabilityRule = z.infer<typeof insertAvailabilityRuleSchema>;
export type AvailabilityRule = typeof availabilityRulesTable.$inferSelect;
