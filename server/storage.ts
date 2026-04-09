import {
  type User, type InsertUser, users,
  type Claim, type InsertClaim, claims,
  type ClaimFile, type InsertClaimFile, claimFiles,
  type TimelineEvent, type InsertTimelineEvent, timelineEvents,
  type InventoryItem, type InsertInventoryItem, inventoryItems,
  type CommunicationLog, type InsertCommunicationLog, communicationLogs,
  type ChecklistItem, type InsertChecklistItem, checklistItems,
  type SharedAccess, type InsertSharedAccess, sharedAccess,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc, asc } from "drizzle-orm";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

// Create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'homeowner',
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    claim_number TEXT NOT NULL DEFAULT '',
    insurer_name TEXT NOT NULL DEFAULT '',
    policy_number TEXT NOT NULL DEFAULT '',
    incident_date TEXT NOT NULL DEFAULT '',
    incident_type TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    description TEXT NOT NULL DEFAULT '',
    property_address TEXT NOT NULL DEFAULT '',
    total_estimate TEXT NOT NULL DEFAULT '0',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS claim_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'photo',
    room TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    uploaded_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS timeline_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL DEFAULT 'incident',
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    room TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    estimated_value TEXT NOT NULL DEFAULT '0',
    actual_cost TEXT NOT NULL DEFAULT '0',
    condition TEXT NOT NULL DEFAULT 'damaged',
    receipt_available INTEGER NOT NULL DEFAULT 0,
    photo_attached INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS communication_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    contact_name TEXT NOT NULL,
    contact_role TEXT NOT NULL DEFAULT '',
    contact_method TEXT NOT NULL DEFAULT 'phone',
    direction TEXT NOT NULL DEFAULT 'outgoing',
    subject TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    communication_date TEXT NOT NULL,
    follow_up_date TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS checklist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    is_completed INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL DEFAULT 'medium',
    category TEXT NOT NULL DEFAULT 'documentation',
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS shared_access (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'viewer',
    access_token TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT ''
  );
`);

export const db = drizzle(sqlite);

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Claims
  getClaim(id: number): Promise<Claim | undefined>;
  getClaimsByUser(userId: number): Promise<Claim[]>;
  createClaim(claim: InsertClaim): Promise<Claim>;
  updateClaim(id: number, claim: Partial<InsertClaim>): Promise<Claim | undefined>;
  deleteClaim(id: number): Promise<void>;

  // Claim Files
  getClaimFile(id: number): Promise<ClaimFile | undefined>;
  getClaimFiles(claimId: number): Promise<ClaimFile[]>;
  getClaimFilesByCategory(claimId: number, category: string): Promise<ClaimFile[]>;
  createClaimFile(file: InsertClaimFile): Promise<ClaimFile>;
  deleteClaimFile(id: number): Promise<void>;

  // Timeline Events
  getTimelineEvent(id: number): Promise<TimelineEvent | undefined>;
  getTimelineEvents(claimId: number): Promise<TimelineEvent[]>;
  createTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent>;
  updateTimelineEvent(id: number, event: Partial<InsertTimelineEvent>): Promise<TimelineEvent | undefined>;
  deleteTimelineEvent(id: number): Promise<void>;

  // Inventory Items
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  getInventoryItems(claimId: number): Promise<InventoryItem[]>;
  getInventoryItemsByRoom(claimId: number, room: string): Promise<InventoryItem[]>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: number, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined>;
  deleteInventoryItem(id: number): Promise<void>;

  // Communication Logs
  getCommunicationLog(id: number): Promise<CommunicationLog | undefined>;
  getCommunicationLogs(claimId: number): Promise<CommunicationLog[]>;
  createCommunicationLog(log: InsertCommunicationLog): Promise<CommunicationLog>;
  updateCommunicationLog(id: number, log: Partial<InsertCommunicationLog>): Promise<CommunicationLog | undefined>;
  deleteCommunicationLog(id: number): Promise<void>;

  // Checklist Items
  getChecklistItem(id: number): Promise<ChecklistItem | undefined>;
  getChecklistItems(claimId: number): Promise<ChecklistItem[]>;
  createChecklistItem(item: InsertChecklistItem): Promise<ChecklistItem>;
  updateChecklistItem(id: number, item: Partial<InsertChecklistItem>): Promise<ChecklistItem | undefined>;
  deleteChecklistItem(id: number): Promise<void>;

  // Shared Access
  getSharedAccess(id: number): Promise<SharedAccess | undefined>;
  getSharedAccessByClaim(claimId: number): Promise<SharedAccess[]>;
  getSharedAccessByToken(token: string): Promise<SharedAccess | undefined>;
  createSharedAccess(access: InsertSharedAccess): Promise<SharedAccess>;
  deleteSharedAccess(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    return db.select().from(users).where(eq(users.id, id)).get();
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return db.select().from(users).where(eq(users.username, username)).get();
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    return db.insert(users).values(insertUser).returning().get();
  }

  // Claims
  async getClaim(id: number): Promise<Claim | undefined> {
    return db.select().from(claims).where(eq(claims.id, id)).get();
  }

  async getClaimsByUser(userId: number): Promise<Claim[]> {
    return db.select().from(claims).where(eq(claims.userId, userId)).all();
  }

  async createClaim(claim: InsertClaim): Promise<Claim> {
    return db.insert(claims).values(claim).returning().get();
  }

  async updateClaim(id: number, claim: Partial<InsertClaim>): Promise<Claim | undefined> {
    return db.update(claims).set(claim).where(eq(claims.id, id)).returning().get();
  }

  async deleteClaim(id: number): Promise<void> {
    db.delete(claims).where(eq(claims.id, id)).run();
  }

  // Claim Files
  async getClaimFile(id: number): Promise<ClaimFile | undefined> {
    return db.select().from(claimFiles).where(eq(claimFiles.id, id)).get();
  }

  async getClaimFiles(claimId: number): Promise<ClaimFile[]> {
    return db.select().from(claimFiles).where(eq(claimFiles.claimId, claimId)).all();
  }

  async getClaimFilesByCategory(claimId: number, category: string): Promise<ClaimFile[]> {
    return db.select().from(claimFiles).where(and(eq(claimFiles.claimId, claimId), eq(claimFiles.category, category))).all();
  }

  async createClaimFile(file: InsertClaimFile): Promise<ClaimFile> {
    return db.insert(claimFiles).values(file).returning().get();
  }

  async deleteClaimFile(id: number): Promise<void> {
    db.delete(claimFiles).where(eq(claimFiles.id, id)).run();
  }

  // Timeline Events
  async getTimelineEvent(id: number): Promise<TimelineEvent | undefined> {
    return db.select().from(timelineEvents).where(eq(timelineEvents.id, id)).get();
  }

  async getTimelineEvents(claimId: number): Promise<TimelineEvent[]> {
    return db.select().from(timelineEvents).where(eq(timelineEvents.claimId, claimId)).orderBy(asc(timelineEvents.eventDate)).all();
  }

  async createTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent> {
    return db.insert(timelineEvents).values(event).returning().get();
  }

  async updateTimelineEvent(id: number, event: Partial<InsertTimelineEvent>): Promise<TimelineEvent | undefined> {
    return db.update(timelineEvents).set(event).where(eq(timelineEvents.id, id)).returning().get();
  }

  async deleteTimelineEvent(id: number): Promise<void> {
    db.delete(timelineEvents).where(eq(timelineEvents.id, id)).run();
  }

  // Inventory Items
  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    return db.select().from(inventoryItems).where(eq(inventoryItems.id, id)).get();
  }

  async getInventoryItems(claimId: number): Promise<InventoryItem[]> {
    return db.select().from(inventoryItems).where(eq(inventoryItems.claimId, claimId)).all();
  }

  async getInventoryItemsByRoom(claimId: number, room: string): Promise<InventoryItem[]> {
    return db.select().from(inventoryItems).where(and(eq(inventoryItems.claimId, claimId), eq(inventoryItems.room, room))).all();
  }

  async createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem> {
    return db.insert(inventoryItems).values(item).returning().get();
  }

  async updateInventoryItem(id: number, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined> {
    return db.update(inventoryItems).set(item).where(eq(inventoryItems.id, id)).returning().get();
  }

  async deleteInventoryItem(id: number): Promise<void> {
    db.delete(inventoryItems).where(eq(inventoryItems.id, id)).run();
  }

  // Communication Logs
  async getCommunicationLog(id: number): Promise<CommunicationLog | undefined> {
    return db.select().from(communicationLogs).where(eq(communicationLogs.id, id)).get();
  }

  async getCommunicationLogs(claimId: number): Promise<CommunicationLog[]> {
    return db.select().from(communicationLogs).where(eq(communicationLogs.claimId, claimId)).orderBy(desc(communicationLogs.communicationDate)).all();
  }

  async createCommunicationLog(log: InsertCommunicationLog): Promise<CommunicationLog> {
    return db.insert(communicationLogs).values(log).returning().get();
  }

  async updateCommunicationLog(id: number, log: Partial<InsertCommunicationLog>): Promise<CommunicationLog | undefined> {
    return db.update(communicationLogs).set(log).where(eq(communicationLogs.id, id)).returning().get();
  }

  async deleteCommunicationLog(id: number): Promise<void> {
    db.delete(communicationLogs).where(eq(communicationLogs.id, id)).run();
  }

  // Checklist Items
  async getChecklistItem(id: number): Promise<ChecklistItem | undefined> {
    return db.select().from(checklistItems).where(eq(checklistItems.id, id)).get();
  }

  async getChecklistItems(claimId: number): Promise<ChecklistItem[]> {
    return db.select().from(checklistItems).where(eq(checklistItems.claimId, claimId)).all();
  }

  async createChecklistItem(item: InsertChecklistItem): Promise<ChecklistItem> {
    return db.insert(checklistItems).values(item).returning().get();
  }

  async updateChecklistItem(id: number, item: Partial<InsertChecklistItem>): Promise<ChecklistItem | undefined> {
    return db.update(checklistItems).set(item).where(eq(checklistItems.id, id)).returning().get();
  }

  async deleteChecklistItem(id: number): Promise<void> {
    db.delete(checklistItems).where(eq(checklistItems.id, id)).run();
  }

  // Shared Access
  async getSharedAccess(id: number): Promise<SharedAccess | undefined> {
    return db.select().from(sharedAccess).where(eq(sharedAccess.id, id)).get();
  }

  async getSharedAccessByClaim(claimId: number): Promise<SharedAccess[]> {
    return db.select().from(sharedAccess).where(eq(sharedAccess.claimId, claimId)).all();
  }

  async getSharedAccessByToken(token: string): Promise<SharedAccess | undefined> {
    return db.select().from(sharedAccess).where(eq(sharedAccess.accessToken, token)).get();
  }

  async createSharedAccess(access: InsertSharedAccess): Promise<SharedAccess> {
    return db.insert(sharedAccess).values(access).returning().get();
  }

  async deleteSharedAccess(id: number): Promise<void> {
    db.delete(sharedAccess).where(eq(sharedAccess.id, id)).run();
  }
}

export const storage = new DatabaseStorage();
