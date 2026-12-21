// components/LoadingView.tsx
import React from "react";
import { StyleSheet, View } from "react-native";
import LottieView from "lottie-react-native";
import { COLORS } from "@/constants/ui";

const LoadingView = () => (
  <View style={styles.container}>
    <LottieView
      source={require("@/assets/lottie/progress.json")}
      autoPlay
      loop
      style={styles.animation}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
  },
  animation: {
    width: 150,
    height: 150,
  },
});

export default LoadingView;
