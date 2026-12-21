// components/CryptoItem.tsx
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import CoinLogo from "@/components/CoinLogo";
import { COLORS, Crypto, SHADOW, formatUsd } from "@/constants/trading";

interface Props {
  crypto: Crypto;
  onBuy: () => void;
  onSell: () => void;
}

const CryptoItem = ({ crypto, onBuy, onSell }: Props) => {
  const change = crypto.price_change_percentage_24h;
  const isUp = (change ?? 0) >= 0;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <CoinLogo crypto={crypto} />
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1}>
            {crypto.name}
          </Text>
          <Text style={styles.symbol}>{crypto.symbol.toUpperCase()}</Text>
        </View>
        <View style={styles.priceBlock}>
          <Text style={styles.price}>{formatUsd(crypto.current_price)}</Text>
          {typeof change === "number" && (
            <View style={[styles.pill, isUp ? styles.pillUp : styles.pillDown]}>
              <Text style={[styles.pillText, isUp ? styles.textUp : styles.textDown]}>
                {isUp ? "+" : ""}
                {change.toFixed(2)}%
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.buyButton]}
          onPress={onBuy}
          accessibilityRole="button"
          accessibilityLabel={`Buy ${crypto.name}`}
          activeOpacity={0.85}
        >
          <Text style={styles.buyText}>Buy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.sellButton]}
          onPress={onSell}
          accessibilityRole="button"
          accessibilityLabel={`Sell ${crypto.name}`}
          activeOpacity={0.85}
        >
          <Text style={styles.sellText}>Sell</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
    ...SHADOW,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  names: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
  },
  symbol: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 1,
  },
  priceBlock: {
    alignItems: "flex-end",
  },
  price: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  pill: {
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pillUp: { backgroundColor: COLORS.buyTint },
  pillDown: { backgroundColor: COLORS.sellTint },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  textUp: { color: COLORS.buy },
  textDown: { color: COLORS.sell },
  actions: {
    flexDirection: "row",
    marginTop: 12,
  },
  button: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  buyButton: {
    backgroundColor: COLORS.buy,
    marginRight: 10,
  },
  sellButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.sell,
  },
  buyText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  sellText: { color: COLORS.sell, fontSize: 14, fontWeight: "600" },
});

export default CryptoItem;
