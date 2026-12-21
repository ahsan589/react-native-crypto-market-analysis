import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LottieView from "lottie-react-native";
import CoinItem from "../component/CoinItem";
import { getMarketData } from "../services/requests";
import ScreenHeader from "@/components/ScreenHeader";
import { COLORS, PAGE_PADDING } from "@/constants/ui";

type Coin = {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  image: string;
  genesis_date?: string;
};

const TABS = [
  { key: "all", label: "All" },
  { key: "gainers", label: "Gainers" },
  { key: "losers", label: "Losers" },
  { key: "new", label: "New" },
  { key: "volume", label: "Volume" },
  { key: "marketcap", label: "Market cap" },
];

const CryptoScreen = () => {
  const insets = useSafeAreaInsets();
  const containerStyle = [
    { flex: 1, backgroundColor: COLORS.background, paddingTop: insets.top, paddingBottom: insets.bottom },
    styles.screen,
  ];
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedTab, setSelectedTab] = useState("all");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isNewCoin = (coin: Coin) => {
    if (!coin.genesis_date) return false;
    const genesisTimestamp = new Date(coin.genesis_date).getTime();
    return Date.now() - genesisTimestamp <= 7 * 24 * 60 * 60 * 1000;
  };

  const filterCoins = () => {
    switch (selectedTab) {
      case "gainers":
        return coins
          .filter((coin) => coin.price_change_percentage_24h > 0)
          .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
      case "losers":
        return coins
          .filter((coin) => coin.price_change_percentage_24h < 0)
          .sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h);
      case "new":
        return coins
          .filter(isNewCoin)
          .sort((a, b) => new Date(b.genesis_date || 0).getTime() - new Date(a.genesis_date || 0).getTime());
      case "volume":
        return [...coins].sort((a, b) => b.total_volume - a.total_volume);
      case "marketcap":
        return [...coins].sort((a, b) => b.market_cap - a.market_cap);
      default:
        return coins;
    }
  };

  const fetchCoins = async (pageNumber: number) => {
    if (loading) return;
    setLoading(true);
    try {
      const response = await getMarketData(pageNumber);
      const newCoins: Coin[] = response || [];
      // Drop coins we already have (checked against the latest list, not a stale copy)
      setCoins((prev) => {
        const known = new Set(prev.map((coin) => coin.id));
        return [...prev, ...newCoins.filter((coin) => !known.has(coin.id))];
      });
      setPage(pageNumber);
    } catch (error) {
      console.error("Error fetching coins:", error);
    } finally {
      setLoading(false);
    }
  };

  const refetchCoins = async () => {
    setLoading(true);
    try {
      const response = await getMarketData(1);
      setCoins(response || []);
      setPage(1);
    } catch (error) {
      console.error("Error refetching coins:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoins(page);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Cryptoassets"
        subtitle="Powered by Crypto Market Analysis"
        animation={require("../assets/lottie/main.json")}
      />

      <View style={styles.tabsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {TABS.map((tab) => {
            const selected = selectedTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tab, selected && styles.tabActive]}
                onPress={() => setSelectedTab(tab.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                activeOpacity={0.85}
              >
                <Text style={[styles.tabText, selected && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <FlatList
          data={filterCoins()}
          renderItem={({ item }) => <CoinItem marketCoin={item} />}
          keyExtractor={(item) => item.id}
          onEndReached={() => fetchCoins(page + 1)}
          onEndReachedThreshold={0.5}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refetchCoins}
              colors={[COLORS.violet]}
              tintColor={COLORS.violet}
            />
          }
          ListEmptyComponent={
            loading ? (
              <View style={styles.empty}>
                <LottieView
                  source={require("../assets/lottie/progress.json")}
                  autoPlay
                  loop
                  style={styles.loadingAnimation}
                />
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptyHint}>No coins match this tab right now.</Text>
              </View>
            )
          }
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabsWrap: {
    marginBottom: 12,
  },
  tabs: {
    paddingHorizontal: PAGE_PADDING,
  },
  tab: {
    height: 44,
    paddingHorizontal: 18,
    marginRight: 8,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: {
    backgroundColor: COLORS.text,
    borderColor: COLORS.text,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    paddingBottom: 24,
  },
  empty: {
    alignItems: "center",
    marginTop: 60,
  },
  loadingAnimation: {
    width: 150,
    height: 150,
  },
  emptyCard: {
    alignItems: "center",
    marginHorizontal: PAGE_PADDING,
    marginTop: 24,
    padding: 24,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
  },
  emptyHint: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
  },
});

export default CryptoScreen;
