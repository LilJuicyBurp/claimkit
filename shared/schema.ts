import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull().default(""),
  email: text("email").notNull().default(""),
  role: text("role").notNull().default("homeowner"), // homeowner, renter, adjuster, contractor
  createdAt: text("created_at").notNull().default(""),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Claims
export const claims = sqliteTable("claims", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  claimNumber: text("claim_number").notNull().default(""),
  insurerName: text("insurer_name").notNull().default(""),
  policyNumber: text("policy_number").notNull().default(""),
  incidentDate: text("incident_date").notNull().default(""),
  incidentType: text("incident_type").notNull().default(""), // fire, water, storm, theft, other
  status: text("status").notNull().default("open"), // open, in_progress, submitted, resolved, closed
  description: text("description").notNull().default(""),
  propertyAddress: text("property_address").notNull().default(""),
  totalEstimate: text("total_estimate").notNull().default("0"),
  createdAt: text("created_at").notNull().default(""),
  updatedAt: text("updated_at").notNull().default(""),
});

export const insertClaimSchema = createInsertSchema(claims).omit({ id: true });
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Claim = typeof claims.$inferSelect;

// Claim files (photos, videos, receipts, PDFs, email notes)
export const claimFiles = sqliteTable("claim_files", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  fileSize: integer("file_size").notNull().default(0),
  category: text("category").notNull().default("photo"), // photo, video, receipt, pdf, email_note
  room: text("room").notNull().default(""), // living_room, kitchen, bedroom, etc.
  description: text("description").notNull().default(""),
  uploadedAt: text("uploaded_at").notNull().default(""),
});

export const insertClaimFileSchema = createInsertSchema(claimFiles).omit({ id: true });
export type InsertClaimFile = z.infer<typeof insertClaimFileSchema>;
export type ClaimFile = typeof claimFiles.$inferSelect;

// Timeline events
export const timelineEvents = sqliteTable("timeline_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  eventDate: text("event_date").notNull(),
  eventTime: text("event_time").notNull().default(""),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  eventType: text("event_type").notNull().default("incident"), // incident, repair, inspection, communication, payment, other
  createdAt: text("created_at").notNull().default(""),
});

export const insertTimelineEventSchema = createInsertSchema(timelineEvents).omit({ id: true });
export type InsertTimelineEvent = z.infer<typeof insertTimelineEventSchema>;
export type TimelineEvent = typeof timelineEvents.$inferSelect;

// Damage inventory (room-by-room or category-by-category)
export const inventoryItems = sqliteTable("inventory_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  itemName: text("item_name").notNull(),
  room: text("room").notNull().default(""),
  category: text("category").notNull().default(""), // furniture, electronics, appliances, clothing, structural, other
  description: text("description").notNull().default(""),
  quantity: integer("quantity").notNull().default(1),
  estimatedValue: text("estimated_value").notNull().default("0"),
  actualCost: text("actual_cost").notNull().default("0"),
  condition: text("condition").notNull().default("damaged"), // destroyed, damaged, repairable, missing
  receiptAvailable: integer("receipt_available").notNull().default(0), // 0 = no, 1 = yes
  photoAttached: integer("photo_attached").notNull().default(0),
  createdAt: text("created_at").notNull().default(""),
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({ id: true });
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InventoryItem = typeof inventoryItems.$inferSelect;

// Communication log
export const communicationLogs = sqliteTable("communication_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  contactName: text("contact_name").notNull(),
  contactRole: text("contact_role").notNull().default(""), // adjuster, contractor, agent, insurer, other
  contactMethod: text("contact_method").notNull().default("phone"), // phone, email, in_person, letter, portal
  direction: text("direction").notNull().default("outgoing"), // incoming, outgoing
  subject: text("subject").notNull().default(""),
  notes: text("notes").notNull().default(""),
  communicationDate: text("communication_date").notNull(),
  followUpDate: text("follow_up_date").notNull().default(""),
  createdAt: text("created_at").notNull().default(""),
});

export const insertCommunicationLogSchema = createInsertSchema(communicationLogs).omit({ id: true });
export type InsertCommunicationLog = z.infer<typeof insertCommunicationLogSchema>;
export type CommunicationLog = typeof communicationLogs.$inferSelect;

// Checklist items (missing documentation)
export const checklistItems = sqliteTable("checklist_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  isCompleted: integer("is_completed").notNull().default(0),
  priority: text("priority").notNull().default("medium"), // high, medium, low
  category: text("category").notNull().default("documentation"), // documentation, photo, receipt, form, other
  createdAt: text("created_at").notNull().default(""),
});

export const insertChecklistItemSchema = createInsertSchema(checklistItems).omit({ id: true });
export type InsertChecklistItem = z.infer<typeof insertChecklistItemSchema>;
export type ChecklistItem = typeof checklistItems.$inferSelect;

// Shared access
export const sharedAccess = sqliteTable("shared_access", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  claimId: integer("claim_id").notNull(),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  role: text("role").notNull().default("viewer"), // viewer, editor, contractor
  accessToken: text("access_token").notNull(),
  createdAt: text("created_at").notNull().default(""),
});

export const insertSharedAccessSchema = createInsertSchema(sharedAccess).omit({ id: true });
export type InsertSharedAccess = z.infer<typeof insertSharedAccessSchema>;
export type SharedAccess = typeof sharedAccess.$inferSelect;
