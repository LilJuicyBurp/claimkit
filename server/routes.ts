import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import fs from "fs";

// Ensure uploads directory exists
const uploadsDir = path.resolve("./uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // ── Auth ──
  app.post("/api/auth/register", async (req, res) => {
    try {
      const body = z.object({
        username: z.string().min(1),
        password: z.string().min(1),
        fullName: z.string().optional(),
        email: z.string().optional(),
      }).parse(req.body);

      const existing = await storage.getUserByUsername(body.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser({
        username: body.username,
        password: body.password,
        fullName: body.fullName || "",
        email: body.email || "",
        role: "homeowner",
        createdAt: new Date().toISOString(),
      });

      return res.json({ id: user.id, username: user.username });
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const body = z.object({
        username: z.string().min(1),
        password: z.string().min(1),
      }).parse(req.body);

      const user = await storage.getUserByUsername(body.username);
      if (!user || user.password !== body.password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      return res.json({ id: user.id, username: user.username });
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.get("/api/auth/me", async (_req, res) => {
    // For demo, return user 1 or create one
    let user = await storage.getUser(1);
    if (!user) {
      user = await storage.createUser({
        username: "demo",
        password: "demo",
        fullName: "Demo User",
        email: "demo@claimkit.app",
        role: "homeowner",
        createdAt: new Date().toISOString(),
      });
    }
    return res.json(user);
  });

  // Helper: ensure demo user exists
  async function ensureUser() {
    let user = await storage.getUser(1);
    if (!user) {
      user = await storage.createUser({
        username: "demo",
        password: "demo",
        fullName: "Demo User",
        email: "demo@claimkit.app",
        role: "homeowner",
        createdAt: new Date().toISOString(),
      });
    }
    return user;
  }

  // ── Claims ──
  app.get("/api/claims", async (_req, res) => {
    const user = await ensureUser();
    const allClaims = await storage.getClaimsByUser(user.id);
    return res.json(allClaims);
  });

  app.post("/api/claims", async (req, res) => {
    try {
      const body = z.object({
        title: z.string().min(1),
        claimNumber: z.string().optional(),
        insurerName: z.string().optional(),
        policyNumber: z.string().optional(),
        incidentDate: z.string().optional(),
        incidentType: z.string().optional(),
        description: z.string().optional(),
        propertyAddress: z.string().optional(),
        status: z.string().optional(),
      }).parse(req.body);

      const now = new Date().toISOString();
      const claim = await storage.createClaim({
        userId: 1,
        title: body.title,
        claimNumber: body.claimNumber || "",
        insurerName: body.insurerName || "",
        policyNumber: body.policyNumber || "",
        incidentDate: body.incidentDate || "",
        incidentType: body.incidentType || "",
        status: body.status || "open",
        description: body.description || "",
        propertyAddress: body.propertyAddress || "",
        totalEstimate: "0",
        createdAt: now,
        updatedAt: now,
      });

      return res.status(201).json(claim);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.get("/api/claims/:id", async (req, res) => {
    const claim = await storage.getClaim(Number(req.params.id));
    if (!claim) return res.status(404).json({ message: "Claim not found" });
    return res.json(claim);
  });

  app.patch("/api/claims/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getClaim(id);
      if (!existing) return res.status(404).json({ message: "Claim not found" });

      const updated = await storage.updateClaim(id, {
        ...req.body,
        updatedAt: new Date().toISOString(),
      });
      return res.json(updated);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteClaim(id);
    return res.json({ success: true });
  });

  // ── Claim Files ──
  app.post("/api/claims/:id/files", upload.single("file"), async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const claim = await storage.getClaim(claimId);
      if (!claim) return res.status(404).json({ message: "Claim not found" });

      const file = req.file;
      if (!file) return res.status(400).json({ message: "No file uploaded" });

      const claimFile = await storage.createClaimFile({
        claimId,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        category: (req.body.category as string) || "photo",
        room: (req.body.room as string) || "",
        description: (req.body.description as string) || "",
        uploadedAt: new Date().toISOString(),
      });

      return res.status(201).json(claimFile);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.get("/api/claims/:id/files", async (req, res) => {
    const claimId = Number(req.params.id);
    const category = req.query.category as string | undefined;
    let files;
    if (category) {
      files = await storage.getClaimFilesByCategory(claimId, category);
    } else {
      files = await storage.getClaimFiles(claimId);
    }
    return res.json(files);
  });

  app.get("/api/claims/:id/files/:fileId", async (req, res) => {
    const file = await storage.getClaimFile(Number(req.params.fileId));
    if (!file) return res.status(404).json({ message: "File not found" });
    return res.json(file);
  });

  app.delete("/api/claims/:id/files/:fileId", async (req, res) => {
    const file = await storage.getClaimFile(Number(req.params.fileId));
    if (file) {
      const filePath = path.join(uploadsDir, file.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    await storage.deleteClaimFile(Number(req.params.fileId));
    return res.json({ success: true });
  });

  app.get("/api/files/:fileName", (req, res) => {
    const filePath = path.join(uploadsDir, req.params.fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found" });
    }
    return res.sendFile(filePath);
  });

  // ── Timeline Events ──
  app.get("/api/claims/:id/timeline", async (req, res) => {
    const events = await storage.getTimelineEvents(Number(req.params.id));
    return res.json(events);
  });

  app.post("/api/claims/:id/timeline", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const body = z.object({
        eventDate: z.string().min(1),
        eventTime: z.string().optional(),
        title: z.string().min(1),
        description: z.string().optional(),
        eventType: z.string().optional(),
      }).parse(req.body);

      const event = await storage.createTimelineEvent({
        claimId,
        eventDate: body.eventDate,
        eventTime: body.eventTime || "",
        title: body.title,
        description: body.description || "",
        eventType: body.eventType || "incident",
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json(event);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.patch("/api/claims/:id/timeline/:eventId", async (req, res) => {
    try {
      const updated = await storage.updateTimelineEvent(Number(req.params.eventId), req.body);
      if (!updated) return res.status(404).json({ message: "Event not found" });
      return res.json(updated);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id/timeline/:eventId", async (req, res) => {
    await storage.deleteTimelineEvent(Number(req.params.eventId));
    return res.json({ success: true });
  });

  // ── Inventory Items ──
  app.get("/api/claims/:id/inventory", async (req, res) => {
    const room = req.query.room as string | undefined;
    const claimId = Number(req.params.id);
    let items;
    if (room) {
      items = await storage.getInventoryItemsByRoom(claimId, room);
    } else {
      items = await storage.getInventoryItems(claimId);
    }
    return res.json(items);
  });

  app.post("/api/claims/:id/inventory", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const body = z.object({
        itemName: z.string().min(1),
        room: z.string().optional(),
        category: z.string().optional(),
        description: z.string().optional(),
        quantity: z.number().optional(),
        estimatedValue: z.string().optional(),
        actualCost: z.string().optional(),
        condition: z.string().optional(),
        receiptAvailable: z.number().optional(),
        photoAttached: z.number().optional(),
      }).parse(req.body);

      const item = await storage.createInventoryItem({
        claimId,
        itemName: body.itemName,
        room: body.room || "",
        category: body.category || "",
        description: body.description || "",
        quantity: body.quantity || 1,
        estimatedValue: body.estimatedValue || "0",
        actualCost: body.actualCost || "0",
        condition: body.condition || "damaged",
        receiptAvailable: body.receiptAvailable || 0,
        photoAttached: body.photoAttached || 0,
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json(item);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.patch("/api/claims/:id/inventory/:itemId", async (req, res) => {
    try {
      const updated = await storage.updateInventoryItem(Number(req.params.itemId), req.body);
      if (!updated) return res.status(404).json({ message: "Item not found" });
      return res.json(updated);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id/inventory/:itemId", async (req, res) => {
    await storage.deleteInventoryItem(Number(req.params.itemId));
    return res.json({ success: true });
  });

  // ── Communication Logs ──
  app.get("/api/claims/:id/communications", async (req, res) => {
    const logs = await storage.getCommunicationLogs(Number(req.params.id));
    return res.json(logs);
  });

  app.post("/api/claims/:id/communications", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const body = z.object({
        contactName: z.string().min(1),
        contactRole: z.string().optional(),
        contactMethod: z.string().optional(),
        direction: z.string().optional(),
        subject: z.string().optional(),
        notes: z.string().optional(),
        communicationDate: z.string().min(1),
        followUpDate: z.string().optional(),
      }).parse(req.body);

      const log = await storage.createCommunicationLog({
        claimId,
        contactName: body.contactName,
        contactRole: body.contactRole || "",
        contactMethod: body.contactMethod || "phone",
        direction: body.direction || "outgoing",
        subject: body.subject || "",
        notes: body.notes || "",
        communicationDate: body.communicationDate,
        followUpDate: body.followUpDate || "",
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json(log);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.patch("/api/claims/:id/communications/:logId", async (req, res) => {
    try {
      const updated = await storage.updateCommunicationLog(Number(req.params.logId), req.body);
      if (!updated) return res.status(404).json({ message: "Log not found" });
      return res.json(updated);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id/communications/:logId", async (req, res) => {
    await storage.deleteCommunicationLog(Number(req.params.logId));
    return res.json({ success: true });
  });

  // ── Checklist Items ──
  app.get("/api/claims/:id/checklist", async (req, res) => {
    const items = await storage.getChecklistItems(Number(req.params.id));
    return res.json(items);
  });

  app.post("/api/claims/:id/checklist", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const body = z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        priority: z.string().optional(),
        category: z.string().optional(),
        isCompleted: z.number().optional(),
      }).parse(req.body);

      const item = await storage.createChecklistItem({
        claimId,
        title: body.title,
        description: body.description || "",
        priority: body.priority || "medium",
        category: body.category || "documentation",
        isCompleted: body.isCompleted || 0,
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json(item);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.patch("/api/claims/:id/checklist/:itemId", async (req, res) => {
    try {
      const updated = await storage.updateChecklistItem(Number(req.params.itemId), req.body);
      if (!updated) return res.status(404).json({ message: "Item not found" });
      return res.json(updated);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id/checklist/:itemId", async (req, res) => {
    await storage.deleteChecklistItem(Number(req.params.itemId));
    return res.json({ success: true });
  });

  // ── Shared Access ──
  app.get("/api/claims/:id/sharing", async (req, res) => {
    const access = await storage.getSharedAccessByClaim(Number(req.params.id));
    return res.json(access);
  });

  app.post("/api/claims/:id/sharing", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const body = z.object({
        email: z.string().min(1),
        name: z.string().optional(),
        role: z.string().optional(),
      }).parse(req.body);

      const access = await storage.createSharedAccess({
        claimId,
        email: body.email,
        name: body.name || "",
        role: body.role || "viewer",
        accessToken: uuidv4(),
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json(access);
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/claims/:id/sharing/:shareId", async (req, res) => {
    await storage.deleteSharedAccess(Number(req.params.shareId));
    return res.json({ success: true });
  });

  // ── Export ──
  app.get("/api/claims/:id/export", async (req, res) => {
    const claimId = Number(req.params.id);
    const claim = await storage.getClaim(claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found" });

    const [files, timeline, inventory, communications, checklist, sharing] = await Promise.all([
      storage.getClaimFiles(claimId),
      storage.getTimelineEvents(claimId),
      storage.getInventoryItems(claimId),
      storage.getCommunicationLogs(claimId),
      storage.getChecklistItems(claimId),
      storage.getSharedAccessByClaim(claimId),
    ]);

    const exportData = {
      claim,
      files,
      timeline,
      inventory,
      communications,
      checklist,
      sharing,
      exportedAt: new Date().toISOString(),
    };

    res.setHeader("Content-Disposition", `attachment; filename="claim-${claimId}-export.json"`);
    res.setHeader("Content-Type", "application/json");
    return res.json(exportData);
  });

  // ── Seed sample data ──
  app.post("/api/claims/:id/seed", async (req, res) => {
    try {
      const claimId = Number(req.params.id);
      const claim = await storage.getClaim(claimId);
      if (!claim) return res.status(404).json({ message: "Claim not found" });

      // Timeline events
      const timelineData = [
        { claimId, eventDate: "2026-03-15", eventTime: "14:30", title: "Water damage discovered", description: "Found water pooling in basement after heavy rainfall. Water was seeping through foundation wall.", eventType: "incident" as const, createdAt: new Date().toISOString() },
        { claimId, eventDate: "2026-03-16", eventTime: "09:00", title: "Insurance company contacted", description: "Called State Farm to file initial claim. Spoke with claims rep Jennifer Martinez.", eventType: "communication" as const, createdAt: new Date().toISOString() },
        { claimId, eventDate: "2026-03-18", eventTime: "10:00", title: "Adjuster inspection scheduled", description: "Adjuster Tom Wilson confirmed visit for March 20th between 10am-12pm.", eventType: "inspection" as const, createdAt: new Date().toISOString() },
        { claimId, eventDate: "2026-03-20", eventTime: "10:30", title: "Adjuster site visit completed", description: "Tom Wilson inspected damage, took photos, and measured affected areas. Preliminary estimate discussed.", eventType: "inspection" as const, createdAt: new Date().toISOString() },
      ];

      // Inventory items
      const inventoryData = [
        { claimId, itemName: "Sectional Sofa", room: "basement", category: "furniture", description: "3-piece sectional, water-damaged upholstery and frame", quantity: 1, estimatedValue: "2400", actualCost: "0", condition: "damaged" as const, receiptAvailable: 1, photoAttached: 1, createdAt: new Date().toISOString() },
        { claimId, itemName: "Area Rug (8x10)", room: "basement", category: "furniture", description: "Wool area rug, completely saturated and developing mold", quantity: 1, estimatedValue: "800", actualCost: "0", condition: "destroyed" as const, receiptAvailable: 0, photoAttached: 1, createdAt: new Date().toISOString() },
        { claimId, itemName: "55\" Samsung TV", room: "basement", category: "electronics", description: "Wall-mounted TV, water damage to electrical components", quantity: 1, estimatedValue: "650", actualCost: "0", condition: "destroyed" as const, receiptAvailable: 1, photoAttached: 1, createdAt: new Date().toISOString() },
        { claimId, itemName: "Drywall Sections", room: "basement", category: "structural", description: "Multiple drywall sections along north and east walls showing water damage up to 3 feet", quantity: 8, estimatedValue: "200", actualCost: "0", condition: "damaged" as const, receiptAvailable: 0, photoAttached: 1, createdAt: new Date().toISOString() },
        { claimId, itemName: "Carpet (400 sq ft)", room: "basement", category: "structural", description: "Wall-to-wall carpet, saturated and unsalvageable", quantity: 1, estimatedValue: "1600", actualCost: "0", condition: "destroyed" as const, receiptAvailable: 0, photoAttached: 1, createdAt: new Date().toISOString() },
        { claimId, itemName: "Dehumidifier", room: "basement", category: "appliances", description: "Portable unit damaged by flooding", quantity: 1, estimatedValue: "350", actualCost: "0", condition: "destroyed" as const, receiptAvailable: 1, photoAttached: 0, createdAt: new Date().toISOString() },
      ];

      // Communication logs
      const commData = [
        { claimId, contactName: "Jennifer Martinez", contactRole: "adjuster", contactMethod: "phone" as const, direction: "outgoing" as const, subject: "Initial claim filing", notes: "Filed claim #WD-2026-0847. Jennifer confirmed coverage for water damage. Deductible is $1,000.", communicationDate: "2026-03-16", followUpDate: "2026-03-18", createdAt: new Date().toISOString() },
        { claimId, contactName: "Tom Wilson", contactRole: "adjuster", contactMethod: "email" as const, direction: "incoming" as const, subject: "Inspection confirmation", notes: "Confirmed inspection scheduled for March 20th. Asked to have all affected areas accessible.", communicationDate: "2026-03-18", followUpDate: "", createdAt: new Date().toISOString() },
        { claimId, contactName: "ABC Restoration Co.", contactRole: "contractor", contactMethod: "phone" as const, direction: "outgoing" as const, subject: "Emergency water extraction quote", notes: "Quoted $2,800 for water extraction and initial drying. Can start within 24 hours.", communicationDate: "2026-03-17", followUpDate: "2026-03-21", createdAt: new Date().toISOString() },
      ];

      // Checklist items
      const checklistData = [
        { claimId, title: "Take photos of all damaged areas", description: "Document every room and item with clear, well-lit photos", priority: "high" as const, category: "photo" as const, isCompleted: 1, createdAt: new Date().toISOString() },
        { claimId, title: "File police report (if applicable)", description: "Required for theft or vandalism claims", priority: "medium" as const, category: "form" as const, isCompleted: 0, createdAt: new Date().toISOString() },
        { claimId, title: "Gather purchase receipts for damaged items", description: "Check email, bank statements, and filing cabinet", priority: "high" as const, category: "receipt" as const, isCompleted: 0, createdAt: new Date().toISOString() },
        { claimId, title: "Get contractor repair estimates", description: "Obtain at least 2-3 written estimates", priority: "high" as const, category: "documentation" as const, isCompleted: 0, createdAt: new Date().toISOString() },
        { claimId, title: "Complete Proof of Loss form", description: "Formal sworn statement of the facts of the loss", priority: "medium" as const, category: "form" as const, isCompleted: 0, createdAt: new Date().toISOString() },
        { claimId, title: "Record video walkthrough of damage", description: "Narrated video tour of all affected areas", priority: "medium" as const, category: "photo" as const, isCompleted: 1, createdAt: new Date().toISOString() },
      ];

      await Promise.all([
        ...timelineData.map(d => storage.createTimelineEvent(d)),
        ...inventoryData.map(d => storage.createInventoryItem(d)),
        ...commData.map(d => storage.createCommunicationLog(d)),
        ...checklistData.map(d => storage.createChecklistItem(d)),
      ]);

      // Update claim with some more data
      await storage.updateClaim(claimId, {
        incidentType: claim.incidentType || "water",
        status: "in_progress",
        updatedAt: new Date().toISOString(),
      });

      return res.json({ success: true, message: "Sample data seeded" });
    } catch (e: any) {
      return res.status(400).json({ message: e.message });
    }
  });

  return httpServer;
}
