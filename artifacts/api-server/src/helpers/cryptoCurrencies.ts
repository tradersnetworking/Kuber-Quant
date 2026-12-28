/** Coins and networks supported for wallet deposits and withdrawals. */
export const SUPPORTED_CRYPTO: Record<string, readonly string[]> = {
  USDT: ["TRC20", "BEP20", "ERC20", "Polygon", "Solana"],
  USDC: ["ERC20", "BEP20", "Polygon", "Solana", "TRC20", "Base", "Arc"],
  BTC: ["Bitcoin"],
  ETH: ["ERC20"],
  BNB: ["BEP20"],
  TRX: ["TRON"],
  SOL: ["Solana"],
  POL: ["Polygon", "ERC20"],
  DOGE: ["Dogecoin", "BEP20"],
  LTC: ["Litecoin"],
  XRP: ["XRP Ledger"],
  ZEC: ["Zcash"],
  EURC: ["ERC20", "Solana"],
  USDE: ["ERC20", "BEP20", "Base", "Solana"],
  USDS: ["ERC20", "Solana"],
};

export const CRYPTO_CURRENCIES: ReadonlySet<string> = new Set(Object.keys(SUPPORTED_CRYPTO));

export function isSupportedCryptoCurrency(currency?: string | null): boolean {
  return CRYPTO_CURRENCIES.has((currency || "").trim().toUpperCase());
}

const NETWORK_ALIASES: Record<string, string> = {
  BTC: "BITCOIN",
  ETH: "ERC20",
  ETHEREUM: "ERC20",
  BSC: "BEP20",
  BNB: "BEP20",
  "BNB SMART CHAIN": "BEP20",
  TRON: "TRC20",
  TRX: "TRC20",
  MATIC: "POLYGON",
  SOL: "SOLANA",
  DOGE: "DOGECOIN",
  LTC: "LITECOIN",
  XRP: "XRP LEDGER",
  RIPPLE: "XRP LEDGER",
  ZEC: "ZCASH",
  "ARC NETWORK": "ARC",
};

export function normalizeCryptoNetwork(network?: string | null): string {
  const net = (network || "").trim().toUpperCase();
  return NETWORK_ALIASES[net] ?? net;
}

export function isSupportedCryptoPair(symbol?: string | null, network?: string | null): boolean {
  const chains = SUPPORTED_CRYPTO[(symbol || "").trim().toUpperCase()];
  const net = normalizeCryptoNetwork(network);
  return Boolean(chains?.some(c => normalizeCryptoNetwork(c) === net));
}
