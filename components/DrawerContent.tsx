// components/DrawerContent.tsx
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/ui";

type IconName = keyof typeof Ionicons.glyphMap;

const MENU: { route: string; label: string; icon: IconName }[] = [
  { route: "MarketInsight", label: "Dashboard", icon: "grid-outline" },
  { route: "About", label: "About", icon: "information-circle-outline" },
  { route: "ChangeTheme", label: "Change Theme", icon: "color-palette-outline" },
];

const DrawerContent = (props: any) => {
  // Highlights the page that is currently open
  const activeRoute: string | undefined = props.state?.routes?.[props.state?.index]?.name;

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <View style={styles.glow} />
        <View style={styles.logoTile}>
          <Image source={require("@/assets/images/crypto.png")} style={styles.logo} />
        </View>
        <Text style={styles.appName}>Crypto Market Analysis</Text>
      </View>

      <View style={styles.menu}>
        {MENU.map((item) => {
          const active = activeRoute === item.route;
          return (
            <TouchableOpacity
              key={item.route}
              style={[styles.item, active && styles.itemActive]}
              onPress={() => props.navigation.navigate(item.route)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={item.icon}
                size={22}
                color={active ? COLORS.violet : COLORS.muted}
              />
              <Text style={[styles.itemText, active && styles.itemTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.item}
          onPress={() => props.navigation.navigate("Logout")}
          accessibilityRole="button"
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={22} color={COLORS.sell} />
          <Text style={[styles.itemText, styles.logoutText]}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: COLORS.violet,
  },
  glow: {
    position: "absolute",
    right: -50,
    bottom: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(14, 116, 144, 0.75)",
  },
  logoTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  logo: {
    width: 40,
    height: 40,
    resizeMode: "contain",
  },
  appName: {
    flex: 1,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  menu: {
    marginTop: 20,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 14,
    marginBottom: 4,
    borderRadius: 16,
  },
  itemActive: {
    backgroundColor: COLORS.violetTint,
  },
  itemText: {
    marginLeft: 14,
    fontSize: 15,
    fontWeight: "500",
    color: COLORS.muted,
  },
  itemTextActive: {
    color: COLORS.text,
    fontWeight: "600",
  },
  footer: {
    marginTop: "auto",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  logoutText: {
    color: COLORS.sell,
  },
});

export default DrawerContent;
