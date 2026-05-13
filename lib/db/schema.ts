import { pgTable, serial, text, real, boolean, timestamp, integer } from 'drizzle-orm/pg-core';

export const userPreferences = pgTable('user_preferences', {
  userId: text('user_id').primaryKey(),       // Clerk user ID
  notifyEmail: text('notify_email').notNull(),
  ntfyTopic: text('ntfy_topic'),              // auto-generated or user-customized
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const watches = pgTable('watches', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),          // Clerk user ID — scopes watch to owner
  origin: text('origin').notNull(),
  destination: text('destination').notNull(),
  travelDate: text('travel_date').notNull(),  // YYYY-MM-DD
  targetPrice: real('target_price'),          // alert when any fare drops below this
  active: boolean('active').notNull().default(true),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const priceSnapshots = pgTable('price_snapshots', {
  id: serial('id').primaryKey(),
  watchId: integer('watch_id').notNull().references(() => watches.id),
  trainNumber: text('train_number'),
  routeName: text('route_name'),
  departureTime: text('departure_time'),
  arrivalTime: text('arrival_time'),
  travelClass: text('travel_class'),
  fareFamily: text('fare_family'),
  price: real('price').notNull(),
  inventory: integer('inventory'),
  fetchedAt: timestamp('fetched_at').notNull().defaultNow(),
});

export const alertsSent = pgTable('alerts_sent', {
  id: serial('id').primaryKey(),
  watchId: integer('watch_id').notNull().references(() => watches.id),
  snapshotId: integer('snapshot_id').notNull().references(() => priceSnapshots.id),
  alertType: text('alert_type').notNull(), // 'target_hit' | 'price_drop'
  sentAt: timestamp('sent_at').notNull().defaultNow(),
});

// One row per consolidated notification sent (multiple fares bundled into one message)
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  watchId: integer('watch_id').notNull().references(() => watches.id),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  fareCount: integer('fare_count').notNull(),
  lowestPrice: real('lowest_price').notNull(),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
});

export type UserPreferences = typeof userPreferences.$inferSelect;
export type Watch = typeof watches.$inferSelect;
export type NewWatch = typeof watches.$inferInsert;
export type PriceSnapshot = typeof priceSnapshots.$inferSelect;
export type NewPriceSnapshot = typeof priceSnapshots.$inferInsert;
