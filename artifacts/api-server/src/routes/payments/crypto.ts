import { Router } from "express";
import QRCode from "qrcode";
import { db, paymentGatewaysTable, transactionsTable, notificationsTable } from "@workspace/db";
import { eq, and } from "@workspace/db/orm";
import { requireAuth } from "../../middlewares/auth";
import { ensurePaymentGatewayQrs } from "../../helpers/qrCodeService";
import { mapEnrichedDepositGateway } from "../../helpers/paymentCredentialsService";
import { isSupportedCryptoCurrency } from "../../helpers/cryptoCurrencies";

const router = Router();

router.get("/addresses", requireAuth, async (_req, res) => {
  const gateways = await db.select().from(paymentGatewaysTable)
    .where(and(eq(paymentGatewaysTable.type, "crypto"), eq(paymentGatewaysTable.isEnabled, true)));
  await ensurePaymentGatewayQrs(gateways);
  res.json(gateways.map(g => {
    const mapped = mapEnrichedDepositGateway(g);
    return {
      id: mapped.id,
      name: mapped.name,
      symbol: mapped.symbol,
      network: mapped.network,
      walletAddress: mapped.walletAddress,
      minAmount: mapped.minAmount,
      maxAmount: mapped.maxAmount,
      qrCodeUrl: mapped.qrCodeUrl,
    };
  }));
});

router.get("/qr/:address", requireAuth, async (req, res) => {
  const address = String(req.params.address);
  try {
    const qrDataUrl = await QRCode.toDataURL(address, { width: 256, margin: 2 });
    res.json({ qrDataUrl });
  } catch {
    res.status(500).json({ error: "Failed to generate QR code" });
  }
});

router.post("/deposit", requireAuth, async (req, res) => {
  const { userId } = (req as any).user;
  const { amount, txHash, gatewayId } = req.body;
  const currency = String(req.body.currency || "").trim().toUpperCase();
  if (!amount || !currency || !txHash) {
    res.status(400).json({ error: "amount, currency, and txHash are required" });
    return;
  }
  if (!(Number(amount) > 0)) {
    res.status(400).json({ error: "Amount must be positive" });
    return;
  }
  if (!isSupportedCryptoCurrency(currency)) {
    res.status(400).json({ error: `${currency} deposits are not supported` });
    return;
  }

  let gw: typeof paymentGatewaysTable.$inferSelect | undefined;
  if (gatewayId) {
    const [row] = await db.select().from(paymentGatewaysTable).where(eq(paymentGatewaysTable.id, Number(gatewayId))).limit(1);
    if (!row || !row.isEnabled || row.type !== "crypto" || (row.symbol || "").trim().toUpperCase() !== currency) {
      res.status(400).json({ error: "Invalid crypto gateway" });
      return;
    }
    gw = row;
  }

  const [txn] = await db.insert(transactionsTable).values({
    userId,
    type: "deposit",
    amount: String(amount),
    currency: currency as typeof transactionsTable.$inferSelect.currency,
    status: "pending",
    paymentMethod: `Crypto (${currency}${gw ? ` · ${gw.network || ""}` : ""})`.replace(/ · $/, ""),
    txHash: String(txHash).trim(),
    gatewayProvider: "crypto",
    gatewayOrderId: gatewayId ? String(gatewayId) : null,
    notes: gw
      ? `network:${gw.network || ""}|symbol:${gw.symbol || currency}|wallet:${gw.walletAddress || ""}|Crypto deposit — verify on blockchain before approval`
      : `symbol:${currency}|Crypto deposit — verify on blockchain before approval`,
  }).returning();

  await db.insert(notificationsTable).values({
    userId,
    title: "Crypto Deposit Submitted",
    message: `Your ${amount} ${currency} deposit is pending verification. TX: ${txHash.slice(0, 12)}...`,
    type: "info",
    isRead: false,
  });

  res.status(201).json({
    id: txn.id,
    status: txn.status,
    message: "Crypto deposit submitted for admin verification",
  });
});

export default router;
