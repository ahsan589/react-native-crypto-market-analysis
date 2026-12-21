import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
}

/**
 * Wraps screen content with react-native-safe-area-context SafeAreaView.
 * Replaces the deprecated react-native SafeAreaView and prevents status bar /
 * navigation bar overlap on notch and gesture-navigation devices.
 */
export default function SafeAreaContainer({
  children,
  style,
  backgroundColor,
}: Props) {
  const insets = useSafeAreaInsets();

  const containerStyle: StyleProp<ViewStyle> = [
    { flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom },
    backgroundColor ? { backgroundColor } : {},
    style,
  ];

  return (
    <SafeAreaView style={containerStyle} edges={["top", "bottom", "left", "right"]}>
      {children}
    </SafeAreaView>
  );
}
