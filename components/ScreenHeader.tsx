// components/ScreenHeader.tsx
import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import LottieView from "lottie-react-native";
import { COLORS, PAGE_PADDING } from "@/constants/ui";

interface Props {
  title: string;
  subtitle?: string;
  animation: any; // result of require("../assets/lottie/xxx.json")
  style?: StyleProp<ViewStyle>;
}

// Violet banner with a teal glow (no gradient library needed)
const ScreenHeader = ({ title, subtitle, animation, style }: Props) => (
  <View style={[styles.banner, style]}>
    <View style={styles.glow} />
    <View style={styles.tile}>
      <LottieView source={animation} autoPlay loop style={styles.lottie} />
    </View>
    <View style={styles.text}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: PAGE_PADDING,
    marginTop: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: COLORS.violet,
  },
  glow: {
    position: "absolute",
    right: -60,
    bottom: -90,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(14, 116, 144, 0.75)",
  },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginRight: 14,
  },
  lottie: {
    width: 52,
    height: 52,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: "#FFFFFF",
    marginTop: 2,
  },
});

export default ScreenHeader;
