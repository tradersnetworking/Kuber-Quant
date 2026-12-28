import { useState } from "react";
import { CryptoAssetIcon } from "@/components/wallet/CryptoAssetIcon";
import { PaymentMethodSelect } from "@/components/wallet/PaymentMethodField";
import { trustWalletChainIcon } from "@/components/wallet/crypto-asset-catalog";
import {
  SUPPORTED_COINS,
  normalizeNetwork,
  type SupportedCoin,
  type SupportedNetwork,
} from "@/components/wallet/supported-crypto";

type Props = {
  symbol: string;
  network: string;
  onChange: (symbol: string, network: string) => void;
  coins?: SupportedCoin[];
};

function NetworkIcon({ network }: { network: SupportedNetwork }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-[8px] font-bold text-orange-600 dark:text-orange-400">
        {network.value.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={trustWalletChainIcon(network.iconSlug)}
      alt=""
      className="h-5 w-5 shrink-0 rounded-full object-cover bg-muted dark:bg-white/10"
      onError={() => setFailed(true)}
    />
  );
}

export function CryptoCoinNetworkSelect({ symbol, network, onChange, coins = SUPPORTED_COINS }: Props) {
  const selected = coins.find(c => c.symbol === symbol.trim().toUpperCase());
  const selectedNetwork = selected?.networks.find(n => normalizeNetwork(n.value) === normalizeNetwork(network));

  return (
    <div className="space-y-3 min-w-0">
      <PaymentMethodSelect
        tone="crypto"
        label="Select coin"
        value={selected?.symbol ?? ""}
        onValueChange={next => {
          const coin = coins.find(c => c.symbol === next);
          if (!coin) return;
          onChange(coin.symbol, coin.networks.length === 1 ? coin.networks[0].value : "");
        }}
        placeholder="Choose a coin"
        options={coins.map(c => ({
          value: c.symbol,
          label: (
            <span className="flex items-center gap-2 min-w-0">
              <CryptoAssetIcon symbol={c.symbol} coinName={c.name} size="xs" />
              <span className="font-semibold">{c.ticker}</span>
              {c.name !== c.ticker && <span className="truncate text-xs font-normal text-muted-foreground">{c.name}</span>}
            </span>
          ),
        }))}
      />
      <PaymentMethodSelect
        key={selected?.symbol ?? "none"}
        tone="crypto"
        label="Select network"
        value={selectedNetwork?.value ?? ""}
        onValueChange={next => {
          if (selected) onChange(selected.symbol, next);
        }}
        placeholder={selected ? `Choose ${selected.ticker} network` : "Choose a coin first"}
        disabled={!selected}
        options={(selected?.networks ?? []).map(n => ({
          value: n.value,
          label: (
            <span className="flex items-center gap-2 min-w-0">
              <NetworkIcon network={n} />
              <span className="truncate">{n.label}</span>
            </span>
          ),
        }))}
      />
    </div>
  );
}
