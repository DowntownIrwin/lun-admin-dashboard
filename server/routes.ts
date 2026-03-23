import type { Express, RequestHandler } from "express";
import type { Server } from "http";
import { createHmac, timingSafeEqual } from "crypto";
import { isAuthenticated } from "./replit_integrations/auth";
import { db } from "./db";
import { sponsorRegistrations, vendorRegistrations, ticketPurchases } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_EMAIL = "lightupnorwin@gmail.com";

const isAdmin: RequestHandler = (req, res, next) => {
  const user = req.user as any;
  const email = user?.email;
  if (!email || email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(403).json({ message: "Forbidden: Admin access only" });
  }
  next();
};

const APPS_SCRIPT_API_BASE_URL = process.env.APPS_SCRIPT_API_BASE_URL || "";
const APPS_SCRIPT_API_KEY = process.env.APPS_SCRIPT_API_KEY || "";

const IS_DEMO_MODE = !APPS_SCRIPT_API_BASE_URL || !APPS_SCRIPT_API_KEY;

const mockOverview = {
  totalParticipants: 156,
  totalVendors: 24,
  pendingVendors: 5,
  approvedVendors: 17,
  rejectedVendors: 2,
  totalCheckins: 89,
  participantCheckins: 72,
  vendorCheckins: 17,
  lastUpdated: new Date().toISOString(),
};

const mockParticipants = [
  { id: "p1", name: "Sarah Johnson", email: "sarah.johnson@email.com", phone: "(724) 555-0101", status: "checked-in", registrationDate: "2024-11-15", checkinTime: "2024-12-07 17:32" },
  { id: "p2", name: "Michael Chen", email: "m.chen@email.com", phone: "(724) 555-0102", status: "confirmed", registrationDate: "2024-11-16" },
  { id: "p3", name: "Emily Rodriguez", email: "emily.r@email.com", phone: "(724) 555-0103", status: "checked-in", registrationDate: "2024-11-17", checkinTime: "2024-12-07 17:45" },
  { id: "p4", name: "David Kim", email: "d.kim@email.com", phone: "(724) 555-0104", status: "registered", registrationDate: "2024-11-18" },
  { id: "p5", name: "Jessica Martinez", email: "j.martinez@email.com", phone: "(724) 555-0105", status: "confirmed", registrationDate: "2024-11-19" },
  { id: "p6", name: "Robert Wilson", email: "r.wilson@email.com", phone: "(724) 555-0106", status: "no-show", registrationDate: "2024-11-20" },
  { id: "p7", name: "Amanda Taylor", email: "a.taylor@email.com", phone: "(724) 555-0107", status: "checked-in", registrationDate: "2024-11-21", checkinTime: "2024-12-07 18:01" },
  { id: "p8", name: "Christopher Brown", email: "c.brown@email.com", phone: "(724) 555-0108", status: "confirmed", registrationDate: "2024-11-22" },
];

const mockVendors = [
  { submissionId: "v1", businessName: "Norwin Bakery", contactName: "Maria Santos", email: "maria@norwinbakery.com", phone: "(724) 555-0201", status: "approved", submissionDate: "2024-11-10" },
  { submissionId: "v2", businessName: "Holiday Crafts Co", contactName: "Tom Anderson", email: "tom@holidaycrafts.com", phone: "(724) 555-0202", status: "approved", submissionDate: "2024-11-11" },
  { submissionId: "v3", businessName: "Sweet Treats Confections", contactName: "Lisa Park", email: "lisa@sweettreats.com", phone: "(724) 555-0203", status: "pending", submissionDate: "2024-11-25" },
  { submissionId: "v4", businessName: "Handmade Jewelry by Jane", contactName: "Jane Miller", email: "jane@handmadejewelry.com", phone: "(724) 555-0204", status: "pending", submissionDate: "2024-11-26" },
  { submissionId: "v5", businessName: "Winter Wonderland Decor", contactName: "Steve Thompson", email: "steve@winterdecor.com", phone: "(724) 555-0205", status: "approved", submissionDate: "2024-11-12" },
  { submissionId: "v6", businessName: "Candle Magic", contactName: "Rachel Green", email: "rachel@candlemagic.com", phone: "(724) 555-0206", status: "rejected", submissionDate: "2024-11-13", description: "Artisan candles" },
  { submissionId: "v7", businessName: "Local Honey Farm", contactName: "Bob Williams", email: "bob@localhoney.com", phone: "(724) 555-0207", status: "pending", submissionDate: "2024-11-27" },
];

const mockCheckins = [
  { id: "c1", name: "Sarah Johnson", type: "participant", checkinTime: new Date(Date.now() - 5 * 60000).toISOString(), email: "sarah.johnson@email.com" },
  { id: "c2", name: "Norwin Bakery", type: "vendor", checkinTime: new Date(Date.now() - 15 * 60000).toISOString(), email: "maria@norwinbakery.com" },
  { id: "c3", name: "Emily Rodriguez", type: "participant", checkinTime: new Date(Date.now() - 23 * 60000).toISOString(), email: "emily.r@email.com" },
  { id: "c4", name: "Holiday Crafts Co", type: "vendor", checkinTime: new Date(Date.now() - 45 * 60000).toISOString(), email: "tom@holidaycrafts.com" },
  { id: "c5", name: "Amanda Taylor", type: "participant", checkinTime: new Date(Date.now() - 58 * 60000).toISOString(), email: "a.taylor@email.com" },
  { id: "c6", name: "Winter Wonderland Decor", type: "vendor", checkinTime: new Date(Date.now() - 72 * 60000).toISOString(), email: "steve@winterdecor.com" },
];

async function appsScriptGet(path: string, extraParams: Record<string, string> = {}) {
  if (!APPS_SCRIPT_API_BASE_URL || !APPS_SCRIPT_API_KEY) {
    throw new Error("Apps Script API is not configured");
  }

  const extra = Object.entries(extraParams)
    .map(([k, v]) => `&${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("");
  const url = `${APPS_SCRIPT_API_BASE_URL}?path=${encodeURIComponent(path)}&key=${encodeURIComponent(APPS_SCRIPT_API_KEY)}${extra}`;
  
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  
  if (!response.ok) {
    throw new Error(`Apps Script API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  // Check if the Apps Script returned an error response
  if (data && typeof data === 'object' && data.ok === false && data.error) {
    throw new Error(data.error);
  }

  // Unwrap the data if it's in { ok: true, data: ... } format
  if (data && typeof data === 'object' && data.ok === true && 'data' in data) {
    return data.data;
  }

  return data;
}

async function appsScriptPost(action: string, payload: Record<string, unknown> = {}) {
  if (!APPS_SCRIPT_API_BASE_URL || !APPS_SCRIPT_API_KEY) {
    throw new Error("Apps Script API is not configured");
  }

  const response = await fetch(APPS_SCRIPT_API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      key: APPS_SCRIPT_API_KEY,
      action,
      ...payload,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Apps Script API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  // Check if the Apps Script returned an error response
  if (data && typeof data === 'object' && data.ok === false && data.error) {
    throw new Error(data.error);
  }

  // Unwrap the data if it's in { ok: true, data: ... } format, or return success response
  if (data && typeof data === 'object' && data.ok === true) {
    if ('data' in data) {
      return data.data;
    }
    // For action responses, return success indicator
    return { success: true, message: data.message || "Action completed successfully" };
  }

  return data;
}

const SQUARE_WEBHOOK_SIGNATURE_KEY = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY || "";

function verifySquareSignature(req: any): boolean {
  try {
    const signature = req.headers["x-square-hmacsha256-signature"] as string;
    if (!signature || !SQUARE_WEBHOOK_SIGNATURE_KEY) return false;

    const rawBody = req.rawBody instanceof Buffer
      ? req.rawBody.toString("utf8")
      : typeof req.rawBody === "string" ? req.rawBody : JSON.stringify(req.body);

    const notificationUrl =
      (req.headers["x-forwarded-proto"] || req.protocol) +
      "://" +
      (req.headers["x-forwarded-host"] || req.headers.host) +
      req.originalUrl;

    const hmac = createHmac("sha256", SQUARE_WEBHOOK_SIGNATURE_KEY);
    hmac.update(notificationUrl + rawBody);
    const expected = hmac.digest("base64");

    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ===== Square Webhook (no auth — verified by HMAC signature) =====
  app.post("/api/webhooks/square", async (req, res) => {
    if (!verifySquareSignature(req)) {
      console.warn("Square webhook: invalid signature rejected");
      return res.status(401).json({ error: "Invalid signature" });
    }

    const event = req.body;
    const eventType = event?.type as string | undefined;
    console.log(`Square webhook received: ${eventType}`);

    try {
      if (eventType === "payment.updated" || eventType === "payment.completed") {
        const payment = event?.data?.object?.payment;
        if (!payment) return res.json({ ok: true });

        const squareOrderId: string = payment.order_id || payment.id;
        const squarePaymentId: string = payment.id;
        const status: string = payment.status;
        const referenceId: string | undefined = payment.reference_id;
        const amountMoney = payment.amount_money;
        const amountPaid = amountMoney
          ? (Number(amountMoney.amount) / 100).toFixed(2)
          : null;

        if (status !== "COMPLETED") return res.json({ ok: true });

        // Parse reference_id prefix: "spn:123", "ven:123", "tkt:123"
        if (referenceId) {
          const match = referenceId.match(/^(spn|ven|tkt):(\d+)$/);
          if (match) {
            const [, prefix, rawId] = match;
            const numericId = parseInt(rawId, 10);

            if (prefix === "spn") {
              const updated = await db
                .update(sponsorRegistrations)
                .set({
                  status: "completed",
                  squareOrderId,
                  ...(amountPaid ? { paymentAmount: amountPaid } : {}),
                  updatedAt: new Date(),
                })
                .where(eq(sponsorRegistrations.id, numericId))
                .returning();
              console.log(`Square webhook: sponsor #${numericId} → completed (${updated.length > 0 ? "matched" : "not found"})`);
              return res.json({ ok: true, type: "sponsor", id: numericId });
            }

            if (prefix === "ven") {
              const updated = await db
                .update(vendorRegistrations)
                .set({
                  status: "completed",
                  squareOrderId,
                  ...(amountPaid ? { paymentAmount: amountPaid } : {}),
                })
                .where(eq(vendorRegistrations.id, numericId))
                .returning();
              console.log(`Square webhook: vendor #${numericId} → completed (${updated.length > 0 ? "matched" : "not found"})`);
              return res.json({ ok: true, type: "vendor", id: numericId });
            }

            if (prefix === "tkt") {
              const updated = await db
                .update(ticketPurchases)
                .set({
                  status: "completed",
                  squareOrderId,
                  ...(amountPaid ? { totalAmount: amountPaid } : {}),
                })
                .where(eq(ticketPurchases.id, numericId))
                .returning();
              console.log(`Square webhook: ticket #${numericId} → completed (${updated.length > 0 ? "matched" : "not found"})`);
              return res.json({ ok: true, type: "ticket", id: numericId });
            }
          }
        }

        // Fallback: match by square_order_id across all three tables
        const sponsorMatch = await db
          .select({ id: sponsorRegistrations.id })
          .from(sponsorRegistrations)
          .where(eq(sponsorRegistrations.squareOrderId, squareOrderId));
        if (sponsorMatch.length > 0) {
          await db.update(sponsorRegistrations)
            .set({ status: "completed", updatedAt: new Date(), ...(amountPaid ? { paymentAmount: amountPaid } : {}) })
            .where(eq(sponsorRegistrations.squareOrderId, squareOrderId));
          console.log(`Square webhook: sponsor matched by order_id ${squareOrderId}`);
          return res.json({ ok: true, type: "sponsor", matched: "order_id" });
        }

        const vendorMatch = await db
          .select({ id: vendorRegistrations.id })
          .from(vendorRegistrations)
          .where(eq(vendorRegistrations.squareOrderId, squareOrderId));
        if (vendorMatch.length > 0) {
          await db.update(vendorRegistrations)
            .set({ status: "completed", ...(amountPaid ? { paymentAmount: amountPaid } : {}) })
            .where(eq(vendorRegistrations.squareOrderId, squareOrderId));
          console.log(`Square webhook: vendor matched by order_id ${squareOrderId}`);
          return res.json({ ok: true, type: "vendor", matched: "order_id" });
        }

        const ticketMatch = await db
          .select({ id: ticketPurchases.id })
          .from(ticketPurchases)
          .where(eq(ticketPurchases.squareOrderId, squareOrderId));
        if (ticketMatch.length > 0) {
          await db.update(ticketPurchases)
            .set({ status: "completed", ...(amountPaid ? { totalAmount: amountPaid } : {}) })
            .where(eq(ticketPurchases.squareOrderId, squareOrderId));
          console.log(`Square webhook: ticket matched by order_id ${squareOrderId}`);
          return res.json({ ok: true, type: "ticket", matched: "order_id" });
        }

        console.log(`Square webhook: no match found for order_id ${squareOrderId} / payment ${squarePaymentId}`);
      }

      res.json({ ok: true });
    } catch (error) {
      console.error("Square webhook processing error:", error);
      // Always return 200 so Square doesn't retry endlessly
      res.json({ ok: true });
    }
  });

  app.get("/api/config", isAuthenticated, isAdmin, (_req, res) => {
    res.json({ isDemoMode: IS_DEMO_MODE });
  });

  app.get("/api/overview", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json(mockOverview);
      }
      const data = await appsScriptGet("overview");
      
      // Transform nested API structure to flat structure expected by frontend
      const transformed = {
        totalParticipants: data?.participants?.total ?? 0,
        totalVendors: data?.vendors?.total ?? 0,
        pendingVendors: (data?.vendors?.total ?? 0) - (data?.vendors?.approved ?? 0),
        approvedVendors: data?.vendors?.approved ?? 0,
        rejectedVendors: 0, // API doesn't provide this directly
        totalCheckins: (data?.participants?.checkedIn ?? 0) + (data?.vendors?.checkedIn ?? 0),
        participantCheckins: data?.participants?.checkedIn ?? 0,
        vendorCheckins: data?.vendors?.checkedIn ?? 0,
        lastUpdated: data?.updatedAt,
      };
      
      res.json(transformed);
    } catch (error) {
      console.error("Error fetching overview:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to fetch overview data" });
    }
  });

  app.get("/api/participants", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json(mockParticipants);
      }
      const data = await appsScriptGet("participants");
      res.json(data);
    } catch (error) {
      console.error("Error fetching participants:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to fetch participants" });
    }
  });

  app.get("/api/vendors", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json(mockVendors);
      }
      const data = await appsScriptGet("vendors");
      res.json(data);
    } catch (error) {
      console.error("Error fetching vendors:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to fetch vendors" });
    }
  });

  app.get("/api/checkins/latest", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json(mockCheckins);
      }
      const data = await appsScriptGet("checkins-latest");
      res.json(data);
    } catch (error) {
      console.error("Error fetching check-ins:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to fetch check-ins" });
    }
  });

  app.get("/api/payments/summary", isAuthenticated, isAdmin, async (req, res) => {
    const year = String(req.query.year || new Date().getFullYear());
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;

    if (IS_DEMO_MODE) {
      // Demo mock — mirrors the shape of the live square-summary response
      const demoByPurpose = year === "2025" ? [
        { purpose: "Sponsors", qty: 9, gross: 3050, net: 3050, rows: 9 },
        { purpose: "Participants", qty: 42, gross: 3150, net: 3150, rows: 33 },
        { purpose: "Vendors", qty: 20, gross: 3500, net: 3500, rows: 20 },
      ] : [];
      return res.json({
        filters: { from, to, dateMin: from, dateMax: to },
        totals: { gross: demoByPurpose.reduce((s, p) => s + p.gross, 0), net: demoByPurpose.reduce((s, p) => s + p.net, 0), rows: demoByPurpose.reduce((s, p) => s + p.rows, 0) },
        byPurpose: demoByPurpose,
        byItem: [],
        purposeTotals: Object.fromEntries(demoByPurpose.map(p => [p.purpose, { gross: p.gross, net: p.net, rows: p.rows }])),
        rowsByPurpose: { Sponsors: [], Participants: [], Vendors: [], Other: [] },
      });
    }

    try {
      const data = await appsScriptGet("square-summary", { from, to });
      res.json(data);
    } catch (error) {
      console.error("Error fetching payment summary:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to fetch payment summary" });
    }
  });

  app.post("/api/vendor/approve", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { submissionId, email } = req.body;
      if (!submissionId && !email) {
        return res.status(400).json({ success: false, error: "submissionId or email is required" });
      }
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: `Vendor approved successfully (demo mode)` });
      }
      // Send both identifiers, API can use whichever is available
      const payload: Record<string, string> = {};
      if (submissionId) payload.submissionId = submissionId;
      if (email) payload.email = email;
      const data = await appsScriptPost("vendor_approve", payload);
      res.json(data);
    } catch (error) {
      console.error("Error approving vendor:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to approve vendor" });
    }
  });

  app.post("/api/vendor/reject", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { submissionId, email } = req.body;
      if (!submissionId && !email) {
        return res.status(400).json({ success: false, error: "submissionId or email is required" });
      }
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: `Vendor rejected (demo mode)` });
      }
      // Send both identifiers, API can use whichever is available
      const payload: Record<string, string> = {};
      if (submissionId) payload.submissionId = submissionId;
      if (email) payload.email = email;
      const data = await appsScriptPost("vendor_reject", payload);
      res.json(data);
    } catch (error) {
      console.error("Error rejecting vendor:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to reject vendor" });
    }
  });

  app.post("/api/actions/sendParticipantCheckinLinks", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: "Participant check-in links sent successfully (demo mode)" });
      }
      const data = await appsScriptPost("send_participant_checkin_links");
      res.json(data);
    } catch (error) {
      console.error("Error sending participant check-in links:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to send participant check-in links" });
    }
  });

  app.post("/api/actions/sendVendorCheckinLinks", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: "Vendor check-in links sent successfully (demo mode)" });
      }
      const data = await appsScriptPost("send_vendor_checkin_links");
      res.json(data);
    } catch (error) {
      console.error("Error sending vendor check-in links:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to send vendor check-in links" });
    }
  });

  app.post("/api/actions/runPlacards", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: "Participant placards generated successfully (demo mode)" });
      }
      const data = await appsScriptPost("run_placards");
      res.json(data);
    } catch (error) {
      console.error("Error running placards:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to run placards" });
    }
  });

  app.post("/api/actions/reconcilePayments", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      if (IS_DEMO_MODE) {
        return res.json({ success: true, message: "Payment reconciliation completed successfully (demo mode)" });
      }
      const data = await appsScriptPost("reconcile_payments");
      res.json(data);
    } catch (error) {
      console.error("Error reconciling payments:", error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to reconcile payments" });
    }
  });

  return httpServer;
}
