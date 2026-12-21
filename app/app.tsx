import { Redirect } from "expo-router";

// Expo Router already provides the app's NavigationContainer. Keep this legacy
// route as a redirect instead of mounting a second, nested navigation tree.
export default function AppRoute() {
  return <Redirect href="/dashboard" />;
}
