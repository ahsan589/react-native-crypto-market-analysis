// constants/trading.ts
// Trading types. Colors and formatters now live in constants/ui.ts and are re-exported here.

export { COLORS, SHADOW, formatUsd, formatQuantity } from "@/constants/ui";

export interface Crypto {
  readonly id: string;
  readonly symbol: string;
  readonly name: string;
  readonly current_price: number;
  readonly market_cap: number;
  readonly image?: string;
  readonly price_change_percentage_24h?: number;
}
