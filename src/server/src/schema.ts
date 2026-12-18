import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
export const diary = sqliteTable("diary", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  mood: text("mood").notNull().default(""),
  content: text("content").notNull(),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
export const schedule = sqliteTable("schedule", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  time: text("time").notNull().default(""),
  title: text("title").notNull(),
  done: integer("done").notNull().default(0),
});
export const weights = sqliteTable("weights", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  kg: real("kg").notNull(),
});
export const ledger = sqliteTable("ledger", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  kind: text("kind", { enum: ["income", "expense"] }).notNull(),
  category: text("category").notNull(),
  amount: real("amount").notNull(),
  note: text("note").notNull().default(""),
});
export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  content: text("content").notNull(),
  tag: text("tag").notNull().default(""),
  likes: integer("likes").notNull().default(0),
  liked: integer("liked").notNull().default(0),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  title: text("title").notNull(),
  done: integer("done").notNull().default(0),
  rewarded: integer("rewarded").notNull().default(0),
});
export const gachaItems = sqliteTable("gacha_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  rarity: text("rarity").notNull(),
  icon: text("icon").notNull(),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
export const pet = sqliteTable("pet", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().default("团子"),
  hunger: real("hunger").notNull().default(70),
  mood: real("mood").notNull().default(70),
  energy: real("energy").notNull().default(70),
  exp: integer("exp").notNull().default(0),
  updatedAt: integer("updated_at").notNull().default(0),
});
export const habits = sqliteTable("habits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
});
export const habitChecks = sqliteTable("habit_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  habitId: integer("habit_id").notNull(),
  date: text("date").notNull(),
});
export const chat = sqliteTable("chat", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  role: text("role", { enum: ["user", "char"] }).notNull(),
  character: text("character").notNull(),
  content: text("content").notNull(),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
export const cache = sqliteTable("cache", {
  key: text("key").primaryKey(),
  json: text("json").notNull(),
  fetchedAt: integer("fetched_at").notNull(),
});
