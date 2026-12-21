import React, { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ScreenHeader";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";

const { width } = Dimensions.get("window");
const GAP = 12;
const ITEM_WIDTH = (width - PAGE_PADDING * 2 - GAP) / 2;

type Platform = { name: string; url: string };

const PLATFORMS: Platform[] = [
  { name: "TradingView", url: "https://www.tradingview.com/ideas/" },
  { name: "eToro", url: "https://www.etoro.com/discover/markets/cryptocurrencies" },
  { name: "Binance Social", url: "https://www.binance.com/en/feed" },
  { name: "CoinMarketCap Community", url: "https://coinmarketcap.com/community/" },
  { name: "Zignaly", url: "https://zignaly.com/#top-traders" },
  { name: "3Commas", url: "https://3commas.io/signal-bot" },
  { name: "Shrimpy", url: "https://www.shrimpy.io/" },
  { name: "Bitcointalk", url: "https://bitcointalk.org/" },
  { name: "CoinSpectator", url: "https://coinspectator.com/" },
];

const ICONS: { [key: string]: string } = {
  TradingView: "chart-line",
  eToro: "account-group",
  "Binance Social": "currency-btc",
  "3Commas": "robot",
  Shrimpy: "shield-account",
  Bitcointalk: "forum",
  CoinSpectator: "newspaper",
  Zignaly: "chart-bell-curve-cumulative",
};

// Icon tile colors cycle through these
const TONES = [
  { tint: COLORS.cyanTint, color: COLORS.teal },
  { tint: COLORS.violetTint, color: COLORS.violet },
  { tint: COLORS.amberTint, color: COLORS.amber },
  { tint: COLORS.buyTint, color: COLORS.buy },
  { tint: COLORS.pinkTint, color: COLORS.pink },
];

const SocialTradingScreen = () => {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [webViewKey, setWebViewKey] = useState(0);

  const openPlatform = (platform: Platform) => {
    setSelectedPlatform(platform);
    setWebViewKey((prev) => prev + 1);
  };

  if (selectedPlatform) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.flex}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setSelectedPlatform(null)}
            accessibilityRole="button"
            accessibilityLabel="Back to platforms"
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle} numberOfLines={1}>
            {selectedPlatform.name}
          </Text>
        </View>
        <WebView
          key={webViewKey}
          source={{ uri: selectedPlatform.url }}
          style={styles.flex}
          startInLoadingState
          javaScriptEnabled
          domStorageEnabled
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={COLORS.violet} />
            </View>
          )}
        />
      </SafeAreaView>
    );
  }

  const renderItem = ({ item, index }: { item: Platform; index: number }) => {
    const tone = TONES[index % TONES.length];
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => openPlatform(item)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name}`}
        activeOpacity={0.9}
      >
        <View style={[styles.iconTile, { backgroundColor: tone.tint }]}>
          <MaterialCommunityIcons name={(ICONS[item.name] || "web") as any} size={28} color={tone.color} />
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.flex}>
      <ScreenHeader
        title="Crypto Social Platforms"
        subtitle="Access leading crypto communities"
        animation={require("../assets/lottie/bin.json")}
      />
      <FlatList
        data={PLATFORMS}
        renderItem={renderItem}
        keyExtractor={(item) => item.name}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24 },
  columnWrapper: { justifyContent: "space-between" },
  card: {
    width: ITEM_WIDTH,
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    marginBottom: GAP,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  iconTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text, textAlign: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: PAGE_PADDING,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topBarTitle: { flex: 1, fontSize: 18, fontWeight: "600", color: COLORS.text },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
  },
});

export default SocialTradingScreen;
