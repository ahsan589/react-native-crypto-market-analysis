import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";

type AboutScreenProps = {
  navigation: any;
};

type IconName = keyof typeof Ionicons.glyphMap;

const FEATURES: { icon: IconName; label: string; tint: string; color: string }[] = [
  { icon: "pulse-outline", label: "Real-time data", tint: COLORS.cyanTint, color: COLORS.teal },
  { icon: "trending-up-outline", label: "Gainers and losers", tint: COLORS.buyTint, color: COLORS.buy },
  { icon: "star-outline", label: "Your watchlist", tint: COLORS.amberTint, color: COLORS.amber },
];

export default function AboutScreen({ navigation }: AboutScreenProps) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.banner}>
        <View style={styles.glow} />
        <View style={styles.logoTile}>
          <Image source={require("@/assets/images/crypto.png")} style={styles.logo} />
        </View>
        <Text style={styles.appName}>Crypto Market Analysis</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.description}>
          Crypto Market Analysis is an app designed to provide real-time cryptocurrency data, market
          trends, and user-friendly tools for traders and enthusiasts. Stay updated on top gainers,
          losers, and build your watchlist for personalized tracking.
        </Text>
      </View>

      <View style={styles.features}>
        {FEATURES.map((feature, index) => (
          <View key={feature.label} style={[styles.feature, index > 0 && styles.featureGap]}>
            <View style={[styles.featureIcon, { backgroundColor: feature.tint }]}>
              <Ionicons name={feature.icon} size={22} color={feature.color} />
            </View>
            <Text style={styles.featureLabel}>{feature.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: PAGE_PADDING, paddingBottom: 40 },
  banner: {
    alignItems: "center",
    padding: 28,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: COLORS.violet,
  },
  glow: {
    position: "absolute",
    right: -70,
    bottom: -100,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(14, 116, 144, 0.75)",
  },
  logoTile: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
  },
  logo: { width: 72, height: 72, borderRadius: 18 },
  appName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 16,
    letterSpacing: -0.2,
  },
  card: {
    marginTop: 16,
    padding: 20,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  description: { fontSize: 15, lineHeight: 23, color: COLORS.muted },
  features: { flexDirection: "row", marginTop: 16 },
  feature: {
    flex: 1,
    alignItems: "center",
    padding: 14,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  featureGap: { marginLeft: 12 },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  featureLabel: { fontSize: 12, fontWeight: "600", color: COLORS.text, textAlign: "center" },
});
