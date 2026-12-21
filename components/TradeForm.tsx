// components/TradeForm.tsx
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { COLORS, SHADOW, formatUsd } from "@/constants/trading";

// Quick picks only. Any whole number can still be typed into the leverage field.
const LEVERAGE_PRESETS = [1, 2, 5, 10];

interface Props {
  symbol: string;
  price: number;
  amount: string;
  setAmount: (value: string) => void;
  tradeType: "spot" | "future";
  leverage: number;
  setLeverage: (value: number) => void;
  onSubmit: (action: "buy" | "sell") => void;
}

// Keep only digits and a single decimal point
const sanitizeAmount = (text: string) => {
  const cleaned = text.replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  return rest.length ? `${whole}.${rest.join("")}` : whole;
};

const TradeForm = ({
  symbol,
  price,
  amount,
  setAmount,
  tradeType,
  leverage,
  setLeverage,
  onSubmit,
}: Props) => {
  // Local text so the field can be cleared while typing; the real value is only updated when valid
  const [leverageText, setLeverageText] = useState(String(leverage));

  useEffect(() => {
    setLeverageText(String(leverage));
  }, [leverage]);

  const onLeverageChange = (text: string) => {
    const digits = text.replace(/[^0-9]/g, "");
    setLeverageText(digits);
    const value = parseInt(digits, 10);
    if (Number.isFinite(value) && value >= 1) setLeverage(value);
  };

  const numeric = parseFloat(amount);
  const estimatedCost = Number.isFinite(numeric) ? numeric * price : 0;

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.label}>Amount ({symbol.toUpperCase()})</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={(text) => setAmount(sanitizeAmount(text))}
          placeholder="0.00"
          placeholderTextColor={COLORS.subtle}
          keyboardType="decimal-pad"
          accessibilityLabel={`Amount in ${symbol.toUpperCase()}`}
        />
      </View>

      {tradeType === "future" && (
        <View style={styles.block}>
          <Text style={styles.label}>Leverage</Text>
          <View style={styles.leverageRow}>
            <View style={styles.leverageField}>
              <TextInput
                style={styles.leverageInput}
                value={leverageText}
                onChangeText={onLeverageChange}
                onBlur={() => setLeverageText(String(leverage))}
                keyboardType="number-pad"
                maxLength={3}
                accessibilityLabel="Leverage"
              />
              <Text style={styles.leverageSuffix}>x</Text>
            </View>
            {LEVERAGE_PRESETS.map((option) => {
              const selected = leverage === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => setLeverage(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${option}x leverage`}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                    {option}x
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <View style={[styles.block, styles.costRow]}>
        <Text style={styles.costLabel}>Estimated cost</Text>
        <Text style={styles.costValue}>{formatUsd(estimatedCost)}</Text>
      </View>

      <View style={[styles.block, styles.actions]}>
        <TouchableOpacity
          style={[styles.button, styles.buyButton]}
          onPress={() => onSubmit("buy")}
          accessibilityRole="button"
          activeOpacity={0.85}
        >
          <Text style={styles.buyText}>Buy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.sellButton]}
          onPress={() => onSubmit("sell")}
          accessibilityRole="button"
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
    ...SHADOW,
  },
  block: {
    marginTop: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.muted,
    marginBottom: 8,
  },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.input,
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
  },
  leverageRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  leverageField: {
    width: 76,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.input,
    marginRight: 8,
  },
  leverageInput: {
    minWidth: 28,
    padding: 0,
    fontSize: 16,
    fontWeight: "600",
    textAlign: "right",
    color: COLORS.text,
  },
  leverageSuffix: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.muted,
    marginLeft: 2,
  },
  chip: {
    flex: 1,
    height: 44,
    marginLeft: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
  },
  chipTextActive: {
    color: COLORS.ink,
  },
  costRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  costLabel: {
    fontSize: 13,
    color: COLORS.muted,
  },
  costValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
  },
  actions: {
    flexDirection: "row",
  },
  button: {
    flex: 1,
    height: 52,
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
  buyText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  sellText: { color: COLORS.sell, fontSize: 15, fontWeight: "600" },
});

export default TradeForm;
