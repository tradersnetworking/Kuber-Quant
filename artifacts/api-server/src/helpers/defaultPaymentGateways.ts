import { db, paymentGatewaysTable } from "@workspace/db";
import { eq } from "@workspace/db/orm";
import { logger } from "../lib/logger";
import { isMissingRelationError } from "./pgErrors";

type CryptoGatewaySeed = {
  name: string;
  symbol: string;
  network: string;
  walletAddress: string;
  minAmount: string;
  sortOrder: number;
  description?: string;
};

export const KUBER_WALLETS = {
  evm: "0x16cc3f186fF1ED4B2593F083f2C8a254e43FAe01",
  btc: "bc1qd89xkwntds6k9we98my7g3pjdf7pks3fdlt8td",
  solana: "3nLcyAT49X4iJ2hJLcmbPwmY6ziAvkcXpyt2nRUKpAdQ",
  tron: "TFiDmQ9uRcKfWhFRsUpji6idv4K9kGiuaq",
  doge: "D89Qe6cshtz1BYxd6AWVT1Wfesui7H4Gfa",
  ltc: "ltc1q3spgcck0xyctg5mtugry40ztqat865daynrwhq",
  xrp: "rLLtkJRs2T6cSdDSWxsWyaCbaw884oo2oX",
  zec: "t1P9XsUKVJAEd1aRLo2QSUUdkiY6oF8GBkC",
} as const;

/** Demo addresses shipped in earlier builds; rows still holding these are rewritten on boot. */
const LEGACY_PLACEHOLDER_WALLETS = new Set([
  "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  "TXYZabcdefghijklmnopqrstuvwxyz123456",
  "DDogepartyxxxxxxxxxxxxxxxxxxw1dfn",
  "ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
]);

const W = KUBER_WALLETS;

/** Default crypto deposit wallets. */
export const DEFAULT_CRYPTO_GATEWAYS: CryptoGatewaySeed[] = [
  { name: "Bitcoin (BTC)", symbol: "BTC", network: "Bitcoin", walletAddress: W.btc, minAmount: "50", sortOrder: 10 },
  { name: "Ethereum (ETH)", symbol: "ETH", network: "ERC20", walletAddress: W.evm, minAmount: "50", sortOrder: 11 },
  { name: "USDT (TRC20)", symbol: "USDT", network: "TRC20", walletAddress: W.tron, minAmount: "20", sortOrder: 12, description: "USDT on Tron — low network fees" },
  { name: "USDT (ERC20)", symbol: "USDT", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 13, description: "USDT on Ethereum" },
  { name: "USDT (BEP20)", symbol: "USDT", network: "BEP20", walletAddress: W.evm, minAmount: "20", sortOrder: 14, description: "USDT on BNB Smart Chain (BEP20)" },
  { name: "Tron (TRX)", symbol: "TRX", network: "TRON", walletAddress: W.tron, minAmount: "20", sortOrder: 15 },
  { name: "BNB (BEP20)", symbol: "BNB", network: "BEP20", walletAddress: W.evm, minAmount: "20", sortOrder: 16 },
  { name: "Dogecoin (DOGE)", symbol: "DOGE", network: "Dogecoin", walletAddress: W.doge, minAmount: "20", sortOrder: 17 },
  { name: "Litecoin (LTC)", symbol: "LTC", network: "Litecoin", walletAddress: W.ltc, minAmount: "20", sortOrder: 18 },
  { name: "Ripple (XRP)", symbol: "XRP", network: "XRP Ledger", walletAddress: W.xrp, minAmount: "20", sortOrder: 19 },
  { name: "USDT (Polygon)", symbol: "USDT", network: "Polygon", walletAddress: W.evm, minAmount: "20", sortOrder: 30, description: "USDT on Polygon PoS" },
  { name: "USDT (Solana)", symbol: "USDT", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 31, description: "USDT SPL token on Solana" },
  { name: "USDC (ERC20)", symbol: "USDC", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 32, description: "USDC on Ethereum" },
  { name: "USDC (BEP20)", symbol: "USDC", network: "BEP20", walletAddress: W.evm, minAmount: "20", sortOrder: 33, description: "USDC on BNB Smart Chain" },
  { name: "USDC (Polygon)", symbol: "USDC", network: "Polygon", walletAddress: W.evm, minAmount: "20", sortOrder: 34, description: "USDC on Polygon PoS" },
  { name: "USDC (Base)", symbol: "USDC", network: "Base", walletAddress: W.evm, minAmount: "20", sortOrder: 35, description: "USDC on Base" },
  { name: "USDC (Arc)", symbol: "USDC", network: "Arc", walletAddress: W.evm, minAmount: "20", sortOrder: 36, description: "USDC on Circle Arc network" },
  { name: "USDC (Solana)", symbol: "USDC", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 37, description: "USDC SPL token on Solana" },
  { name: "USDC (TRC20)", symbol: "USDC", network: "TRC20", walletAddress: W.tron, minAmount: "20", sortOrder: 38, description: "USDC on Tron" },
  { name: "Solana (SOL)", symbol: "SOL", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 39 },
  { name: "Polygon (POL)", symbol: "POL", network: "Polygon", walletAddress: W.evm, minAmount: "20", sortOrder: 40 },
  { name: "POL (ERC20)", symbol: "POL", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 41, description: "POL token on Ethereum" },
  { name: "Dogecoin (BEP20)", symbol: "DOGE", network: "BEP20", walletAddress: W.evm, minAmount: "20", sortOrder: 42, description: "Binance-Peg DOGE on BNB Smart Chain" },
  { name: "EURC (ERC20)", symbol: "EURC", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 43, description: "Euro Coin on Ethereum" },
  { name: "EURC (Solana)", symbol: "EURC", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 44, description: "Euro Coin on Solana" },
  { name: "USDe (ERC20)", symbol: "USDE", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 45, description: "Ethena USDe on Ethereum" },
  { name: "USDe (BEP20)", symbol: "USDE", network: "BEP20", walletAddress: W.evm, minAmount: "20", sortOrder: 46, description: "Ethena USDe on BNB Smart Chain" },
  { name: "USDe (Base)", symbol: "USDE", network: "Base", walletAddress: W.evm, minAmount: "20", sortOrder: 47, description: "Ethena USDe on Base" },
  { name: "USDe (Solana)", symbol: "USDE", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 48, description: "Ethena USDe on Solana" },
  { name: "USDS (ERC20)", symbol: "USDS", network: "ERC20", walletAddress: W.evm, minAmount: "20", sortOrder: 49, description: "Sky USDS on Ethereum" },
  { name: "USDS (Solana)", symbol: "USDS", network: "Solana", walletAddress: W.solana, minAmount: "20", sortOrder: 50, description: "Sky USDS on Solana" },
  { name: "Zcash (ZEC)", symbol: "ZEC", network: "Zcash", walletAddress: W.zec, minAmount: "20", sortOrder: 51, description: "Transparent (t1) address only" },
];

function matchesCryptoGateway(
  existing: { symbol?: string | null; network?: string | null },
  seed: CryptoGatewaySeed,
): boolean {
  return (
    (existing.symbol || "").toUpperCase() === seed.symbol.toUpperCase()
    && (existing.network || "").toUpperCase() === seed.network.toUpperCase()
  );
}

let bootstrapInFlight: Promise<void> | null = null;

/** Insert missing crypto gateways (e.g. USDT BEP20) without overwriting admin-configured wallets. */
export async function ensureDefaultCryptoGateways(force = false): Promise<void> {
  if (!force && process.env.BOOTSTRAP_PAYMENT_GATEWAYS === "false") return;
  // Startup callers run concurrently; share one pass so rows are not inserted twice.
  bootstrapInFlight ??= insertMissingCryptoGateways().finally(() => { bootstrapInFlight = null; });
  return bootstrapInFlight;
}

async function insertMissingCryptoGateways(): Promise<void> {
  try {
    const existing = await db.select().from(paymentGatewaysTable);
    const crypto = existing.filter(g => g.type === "crypto");

    let replaced = 0;
    for (const g of crypto) {
      if (!g.walletAddress || !LEGACY_PLACEHOLDER_WALLETS.has(g.walletAddress)) continue;
      const seed = DEFAULT_CRYPTO_GATEWAYS.find(s => matchesCryptoGateway(g, s));
      if (!seed) continue;
      await db.update(paymentGatewaysTable)
        .set({ walletAddress: seed.walletAddress })
        .where(eq(paymentGatewaysTable.id, g.id));
      replaced++;
    }
    if (replaced > 0) logger.info({ replaced }, "Placeholder crypto wallets replaced with official addresses");

    const missing = DEFAULT_CRYPTO_GATEWAYS.filter(
      seed => !crypto.some(g => matchesCryptoGateway(g, seed)),
    );

    if (missing.length === 0) return;

    await db.insert(paymentGatewaysTable).values(
      missing.map(m => ({
        name: m.name,
        type: "crypto",
        symbol: m.symbol,
        network: m.network,
        description: m.description || null,
        walletAddress: m.walletAddress,
        minAmount: m.minAmount,
        isEnabled: true,
        sortOrder: m.sortOrder,
      })),
    );

    logger.info({ count: missing.length, networks: missing.map(m => `${m.symbol}/${m.network}`) }, "Crypto payment gateways backfilled");
  } catch (err) {
    if (isMissingRelationError(err)) {
      logger.warn("payment_gateways table missing — run pnpm db:push");
      return;
    }
    logger.warn({ err }, "Crypto payment gateway bootstrap failed");
  }
}
