import { z } from "zod";
import { pgTable, serial, text, numeric, timestamp, pgEnum, boolean, integer } from "drizzle-orm/pg-core";

export * from "./models/auth";

// ===== Enums (matching LUN site exactly) =====
export const tierEnum = pgEnum("sponsor_tier", ["ruby", "gold", "silver", "bronze"]);
export const paymentMethodEnum = pgEnum("sponsor_payment_method", ["check", "square"]);
export const sponsorStatusEnum = pgEnum("sponsor_status", ["pending", "completed", "cancelled"]);

// ===== sponsor_registrations (mirrors LUN site schema) =====
export const sponsorRegistrations = pgTable("sponsor_registrations", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  tier: tierEnum("tier").notNull(),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  status: sponsorStatusEnum("status").notNull().default("pending"),
  paymentAmount: numeric("payment_amount", { precision: 10, scale: 2 }).notNull(),
  squareOrderId: text("square_order_id"),
  logoUrl: text("logo_url"),
  logoApproved: boolean("logo_approved").default(false),
  websiteUrl: text("website_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type SponsorRegistration = typeof sponsorRegistrations.$inferSelect;
export type InsertSponsorRegistration = typeof sponsorRegistrations.$inferInsert;

// ===== vendor_registrations (LUN site public vendor applications) =====
export const vendorRegistrations = pgTable("vendor_registrations", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  category: text("category"),
  status: text("status").notNull().default("pending"),
  paymentAmount: numeric("payment_amount", { precision: 10, scale: 2 }),
  squareOrderId: text("square_order_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type VendorRegistration = typeof vendorRegistrations.$inferSelect;

// ===== ticket_purchases =====
export const ticketPurchases = pgTable("ticket_purchases", {
  id: serial("id").primaryKey(),
  buyerName: text("buyer_name").notNull(),
  buyerEmail: text("buyer_email").notNull(),
  quantity: integer("quantity").notNull().default(1),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  squareOrderId: text("square_order_id"),
  confirmationNumber: text("confirmation_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type TicketPurchase = typeof ticketPurchases.$inferSelect;

export const overviewSchema = z.object({
  totalParticipants: z.number(),
  totalVendors: z.number(),
  pendingVendors: z.number(),
  approvedVendors: z.number(),
  rejectedVendors: z.number(),
  totalCheckins: z.number(),
  participantCheckins: z.number(),
  vendorCheckins: z.number(),
  lastUpdated: z.string().optional(),
});

export type Overview = z.infer<typeof overviewSchema>;

export const participantSchema = z.object({
  submissionId: z.string().optional(),
  firstName: z.string(),
  lastName: z.string(),
  orgName: z.string().optional(),
  email: z.string(),
  city: z.string().optional(),
  state: z.string().optional(),
  paymentNeeded: z.string().optional(),
  invitedToPay: z.string().optional(),
  paymentStatus: z.string().optional(),
  checkedIn: z.string().optional(),
  checkinTimestamp: z.string().optional(),
  participantNumber: z.string().optional(),
  placardSent: z.string().optional(),
  checkinCode: z.string().optional(),
  checkinLink: z.string().optional(),
});

export type Participant = z.infer<typeof participantSchema>;

// Helper to get full name
export function getParticipantName(p: Participant): string {
  return `${p.firstName} ${p.lastName}`.trim();
}

// Helper to derive status
export function getParticipantStatus(p: Participant): "registered" | "confirmed" | "checked-in" | "no-show" {
  if (p.checkedIn === "Yes" || p.checkedIn === "TRUE" || p.checkinTimestamp) {
    return "checked-in";
  }
  if (p.paymentStatus === "Paid" || p.paymentStatus === "paid") {
    return "confirmed";
  }
  return "registered";
}

export const vendorSchema = z.object({
  submissionId: z.string().optional(),
  businessName: z.string(),
  ownerName: z.string().optional(),
  email: z.string(),
  phone: z.string().optional(),
  selling: z.string().optional(),
  foodVendor: z.string().optional(),
  serveSide: z.string().optional(),
  approvalStatus: z.string().optional(),
  invitedToPay: z.string().optional(),
  paymentStatus: z.string().optional(),
  servSafe: z.string().optional(),
  insurance: z.string().optional(),
  checkedIn: z.string().optional(),
  vendorNumber: z.string().optional(),
  checkinCode: z.string().optional(),
  checkinLink: z.string().optional(),
  amountDue: z.string().optional(),
  paymentLink: z.string().optional(),
});

export type Vendor = z.infer<typeof vendorSchema>;

// Helper to get vendor status
export function getVendorStatus(v: Vendor): "pending" | "approved" | "rejected" {
  const status = v.approvalStatus?.toLowerCase() || "";
  if (status === "approved" || status === "yes") {
    return "approved";
  }
  if (status === "rejected" || status === "no") {
    return "rejected";
  }
  return "pending";
}

export const checkinSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["participant", "vendor"]),
  checkinTime: z.string(),
  email: z.string().optional(),
});

export type Checkin = z.infer<typeof checkinSchema>;

export const actionResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  error: z.string().optional(),
});

export type ActionResponse = z.infer<typeof actionResponseSchema>;
