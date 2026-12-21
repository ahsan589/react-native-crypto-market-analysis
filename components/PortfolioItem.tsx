// components/PortfolioItem.tsx
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import CoinLogo from "@/components/CoinLogo";
import { COLORS, Crypto, SHADOW, formatQuantity, formatUsd } from "@/constants/trading";

interface Props {
  crypto: Crypto;
  quantity: number;
  currentValue: number;
  leverage?: number;
}

const PortfolioItem = ({ crypto, quantity, currentValue, leverage }: Props) => (
  <View style={styles.card}>
    <CoinLogo crypto={crypto} />
    <View style={styles.names}>
      <Text style={styles.name} numberOfLines={1}>
        {crypto.name}
      </Text>
      <Text style={styles.quantity}>
        {formatQuantity(quantity)} {crypto.symbol.toUpperCase()}
      </Text>
    </View>
    <View style={styles.right}>
      <Text style={styles.value}>{formatUsd(currentValue)}</Text>
      {leverage !== undefined && (
        <View style={styles.leveragePill}>
          <Text style={styles.leverageText}>{leverage}x</Text>
        </View>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
    ...SHADOW,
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
  quantity: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 1,
  },
  right: {
    alignItems: "flex-end",
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  leveragePill: {
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: COLORS.violetTint,
  },
  leverageText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.violet,
  },
});

export default PortfolioItem;
