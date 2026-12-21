// components/ErrorView.tsx
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import LottieView from "lottie-react-native";
import { COLORS } from "@/constants/ui";

interface Props {
  message: string;
  onRetry?: () => void;
}

const ErrorView = ({ message, onRetry }: Props) => (
  <View style={styles.container}>
    <LottieView
      source={require("@/assets/lottie/error.json")}
      autoPlay
      loop
      style={styles.animation}
    />
    <Text style={styles.message}>{message}</Text>
    {onRetry ? (
      <TouchableOpacity
        style={styles.button}
        onPress={onRetry}
        accessibilityRole="button"
        activeOpacity={0.85}
      >
        <Text style={styles.buttonText}>Try again</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: COLORS.background,
  },
  animation: {
    width: 120,
    height: 120,
  },
  message: {
    fontSize: 15,
    color: COLORS.sell,
    textAlign: "center",
    marginTop: 12,
  },
  button: {
    height: 44,
    paddingHorizontal: 24,
    marginTop: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.accent,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
  },
});

export default ErrorView;
