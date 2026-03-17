import { pgTable, text, serial, boolean, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const siteSectionSchema = z.object({
  id: z.string(),
  type: z.enum(["hero", "about", "features", "contact", "gallery", "testimonials", "faq", "footer", "custom"]),
  title: z.string(),
  content: z.string(),
  visible: z.boolean(),
  order: z.number(),
});

export const siteControlsSchema = z.object({
  primaryColor: z.string(),
  fontFamily: z.string(),
  layout: z.enum(["modern", "classic", "minimal", "bold"]),
  darkMode: z.boolean(),
});

export type SiteSection = z.infer<typeof siteSectionSchema>;
export type SiteControls = z.infer<typeof siteControlsSchema>;

export const sitesTable = pgTable("sites", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  sourceFileName: text("source_file_name").notNull(),
  sourceFileType: text("source_file_type").notNull(),
  sections: jsonb("sections").notNull().$type<SiteSection[]>().default([]),
  controls: jsonb("controls").notNull().$type<SiteControls>().default({
    primaryColor: "#6366f1",
    fontFamily: "Inter",
    layout: "modern",
    darkMode: false,
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSiteSchema = createInsertSchema(sitesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSite = z.infer<typeof insertSiteSchema>;
export type Site = typeof sitesTable.$inferSelect;
