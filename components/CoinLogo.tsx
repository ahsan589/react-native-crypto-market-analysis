// components/CoinLogo.tsx
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Crypto } from "@/constants/trading";

const SIZE = 40;

const CoinLogo = ({ crypto }: { crypto: Crypto }) => {
  if (crypto.image) {
    return <Image source={{ uri: crypto.image }} style={styles.image} />;
  }
  return (
    <View style={styles.fallback}>
      <Text style={styles.letter}>{crypto.name.charAt(0).toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: "#F1F5F9",
  },
  fallback: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(139, 92, 246, 0.15)",
  },
  letter: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6D28D9",
  },
});

export default CoinLogo;
