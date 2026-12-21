 import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import LottieView from "lottie-react-native";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";

type Props = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  onAction?: () => void;
  actionLabel?: string;
};

const HomeStyleHeader = ({ title, eyebrow, subtitle, onAction, actionLabel }: Props) => (
  <View style={styles.header}>
    <View style={styles.logoTile}>
      <LottieView
        source={require("../assets/lottie/animation.json")}
        autoPlay
        loop
        style={styles.lottie}
      />
    </View>
    <View style={styles.headerText}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
    </View>
    {onAction ? (
      <TouchableOpacity
        style={styles.actionButton}
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={actionLabel || "Open action"}
        activeOpacity={0.8}
      >
        <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: PAGE_PADDING,
    paddingTop: 20,
    paddingBottom: 4,
  },
  logoTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginRight: 12,
  },
  lottie: { width: 48, height: 48 },
  headerText: { flex: 1 },
  eyebrow: { fontSize: 12, color: COLORS.muted },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW,
  },
});

export default HomeStyleHeader;
