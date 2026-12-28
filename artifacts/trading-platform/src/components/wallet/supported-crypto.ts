/** Coins and networks offered in wallet deposit and withdrawal flows. Mirrors api-server cryptoCurrencies. */

export type SupportedNetwork = {
  value: string;
  label: string;
  iconSlug: string;
};

export type SupportedCoin = {
  symbol: string;
  ticker: string;
  name: string;
  networks: SupportedNetwork[];
};

const NET = {
  bitcoin: { value: "Bitcoin", label: "Bitcoin", iconSlug: "bitcoin" },
  ethereum: { value: "ERC20", label: "Ethereum (ERC20)", iconSlug: "ethereum" },
  bsc: { value: "BEP20", label: "BNB Smart Chain (BEP20)", iconSlug: "smartchain" },
  tron: { value: "TRC20", label: "Tron (TRC20)", iconSlug: "tron" },
  tronNative: { value: "TRON", label: "Tron", iconSlug: "tron" },
  polygon: { value: "Polygon", label: "Polygon", iconSlug: "polygon" },
  solana: { value: "Solana", label: "Solana", iconSlug: "solana" },
  base: { value: "Base", label: "Base", iconSlug: "base" },
  arc: { value: "Arc", label: "Arc", iconSlug: "arc" },
  dogecoin: { value: "Dogecoin", label: "Dogecoin", iconSlug: "doge" },
  litecoin: { value: "Litecoin", label: "Litecoin", iconSlug: "litecoin" },
  xrp: { value: "XRP Ledger", label: "XRP Ledger", iconSlug: "ripple" },
  zcash: { value: "Zcash", label: "Zcash (transparent)", iconSlug: "zcash" },
} satisfies Record<string, SupportedNetwork>;

function coin(symbol: string, name: string, networks: SupportedNetwork[], ticker = symbol): SupportedCoin {
  return { symbol, ticker, name, networks };
}

export const SUPPORTED_COINS: SupportedCoin[] = [
  coin("USDT", "Tether USD", [NET.tron, NET.bsc, NET.ethereum, NET.polygon, NET.solana]),
  coin("USDC", "USD Coin", [NET.ethereum, NET.bsc, NET.polygon, NET.solana, NET.tron, NET.base, NET.arc]),
  coin("BTC", "Bitcoin", [NET.bitcoin]),
  coin("ETH", "Ethereum", [NET.ethereum]),
  coin("BNB", "BNB", [NET.bsc]),
  coin("TRX", "TRON", [NET.tronNative]),
  coin("SOL", "Solana", [NET.solana]),
  coin("POL", "Polygon", [NET.polygon, NET.ethereum]),
  coin("DOGE", "Dogecoin", [NET.dogecoin, NET.bsc]),
  coin("LTC", "Litecoin", [NET.litecoin]),
  coin("XRP", "XRP", [NET.xrp]),
  coin("ZEC", "Zcash", [NET.zcash]),
  coin("EURC", "Euro Coin", [NET.ethereum, NET.solana]),
  coin("USDE", "Ethena USDe", [NET.ethereum, NET.bsc, NET.base, NET.solana], "USDe"),
  coin("USDS", "Sky Dollar", [NET.ethereum, NET.solana]),
];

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

export function normalizeNetwork(network?: string | null): string {
  const net = (network || "").trim().toUpperCase();
  return NETWORK_ALIASES[net] ?? net;
}

export function findSupportedCoin(symbol?: string | null): SupportedCoin | undefined {
  const sym = (symbol || "").trim().toUpperCase();
  return SUPPORTED_COINS.find(c => c.symbol === sym);
}

export function findSupportedNetwork(symbol?: string | null, network?: string | null): SupportedNetwork | undefined {
  const net = normalizeNetwork(network);
  if (!net) return undefined;
  return findSupportedCoin(symbol)?.networks.find(n => normalizeNetwork(n.value) === net);
}

export function isSupportedCrypto(symbol?: string | null): boolean {
  return Boolean(findSupportedCoin(symbol));
}

export function cryptoTicker(symbol?: string | null): string {
  return findSupportedCoin(symbol)?.ticker ?? (symbol || "").toUpperCase();
}

export function networkLabel(symbol?: string | null, network?: string | null): string {
  return findSupportedNetwork(symbol, network)?.label ?? (network || "");
}
