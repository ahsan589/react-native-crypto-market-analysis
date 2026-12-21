import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Ionicons, AntDesign, FontAwesome, MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Keep the native splash visible while the icon fonts used throughout the app load.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    ...AntDesign.font,
    ...FontAwesome.font,
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#0f0c29" }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="LoginScreen" />
          <Stack.Screen name="SignupScreen" />
          <Stack.Screen name="dashboard" />
          <Stack.Screen name="PriceAlert" options={{ headerShown: true, title: "Price Alert" }} />
          <Stack.Screen name="NewsDetail" options={{ headerShown: true, title: "News" }} />
          <Stack.Screen name="CoinDetailedScreen" options={{ headerShown: true, title: "Coin Details" }} />
          <Stack.Screen name="ExchangeDetailsScreen" options={{ headerShown: true, title: "Exchange" }} />
          <Stack.Screen name="ExchangesScreen" options={{ headerShown: true, title: "Exchanges" }} />
          <Stack.Screen name="VideoScreen" options={{ headerShown: true, title: "Videos" }} />
          <Stack.Screen name="CryptoPricePredictor" options={{ headerShown: true, title: "Price Predictor" }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
