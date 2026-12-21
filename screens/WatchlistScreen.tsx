import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { WatchlistScreenNavigationProp } from "../types/navigation";
import ScreenHeader from "@/components/ScreenHeader";
import LoadingView from "@/components/LoadingView";
import ErrorView from "@/components/ErrorView";
import { COLORS, PAGE_PADDING, SHADOW, formatPercent, formatUsd } from "@/constants/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
interface CoinDetails {
  id: string;
  name: string;
  symbol: string;
  image?: {
    large: string;
  };
  market_data?: {
    current_price?: {
      usd: number;
    };
    price_change_percentage_24h?: number;
  };
}

const WatchlistScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [coins, setCoins] = useState<CoinDetails[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigation = useNavigation<WatchlistScreenNavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isFocused = useIsFocused();

  const loadWatchlist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const jsonValue = await AsyncStorage.getItem("watchlist");
      const storedWatchlist: string[] = jsonValue ? JSON.parse(jsonValue) : [];
      setWatchlist(storedWatchlist);

      const coinsData = await Promise.all(
        storedWatchlist.map(async (coinId) => {
          try {
            const response = await fetch(`https://api.coingecko.com/api/v3/coins/${coinId}`);
            return response.ok ? await response.json() : null;
          } catch (e) {
            console.error(`Error fetching ${coinId}:`, e);
            return null;
          }
        })
      );

      // Filter out null values and invalid responses
      setCoins(coinsData.filter((coin) => coin !== null && coin.id && coin.name));
    } catch (e) {
      console.error("Failed to load watchlist", e);
      setError("Failed to load watchlist. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the screen comes into focus
  useEffect(() => {
    if (isFocused) {
      loadWatchlist();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [isFocused, loadWatchlist, fadeAnim]);

  const removeFromWatchlist = async (coinId: string) => {
    const updatedWatchlist = watchlist.filter((id) => id !== coinId);
    setWatchlist(updatedWatchlist);
    setCoins((prev) => prev.filter((coin) => coin.id !== coinId));
    try {
      await AsyncStorage.setItem("watchlist", JSON.stringify(updatedWatchlist));
    } catch (e) {
      console.error("Failed to update watchlist", e);
    }
  };

  const renderItem = ({ item }: { item: CoinDetails }) => {
    const change = item.market_data?.price_change_percentage_24h ?? 0;
    const isUp = change >= 0;
    const currentPrice = item.market_data?.current_price?.usd ?? 0;

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.main}
          onPress={() => navigation.navigate("CoinDetailedScreen", { coinId: item.id })}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${formatUsd(currentPrice)}`}
          activeOpacity={0.9}
        >
          {item.image?.large ? (
            <Image source={{ uri: item.image.large }} style={styles.coinImage} resizeMode="contain" />
          ) : (
            <View style={[styles.coinImage, styles.coinFallback]}>
              <Text style={styles.coinLetter}>{item.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.coinInfo}>
            <Text style={styles.coinName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.coinSymbol}>{item.symbol.toUpperCase()}</Text>
          </View>
          <View style={styles.priceBlock}>
            <Text style={styles.coinPrice}>{formatUsd(currentPrice)}</Text>
            <View style={[styles.pill, { backgroundColor: isUp ? COLORS.buyTint : COLORS.sellTint }]}>
              <Text style={[styles.pillText, { color: isUp ? COLORS.buy : COLORS.sell }]}>
                {formatPercent(change)}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => removeFromWatchlist(item.id)}
          style={styles.removeButton}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${item.name} from watchlist`}
        >
          <Ionicons name="trash-outline" size={22} color={COLORS.sell} />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={loadWatchlist} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Watchlist"
        subtitle="Track your favorite assets"
        animation={require("../assets/lottie/blew.json")}
      />

      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <FlatList
          data={coins}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Ionicons name="star-outline" size={32} color={COLORS.subtle} />
              <Text style={styles.emptyTitle}>Your watchlist is empty</Text>
              <Text style={styles.emptyHint}>Open a coin and tap Add to Watchlist.</Text>
            </View>
          }
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingLeft: 14,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  main: { flex: 1, flexDirection: "row", alignItems: "center", paddingVertical: 14 },
  coinImage: { width: 44, height: 44, borderRadius: 22, marginRight: 12, backgroundColor: COLORS.input },
  coinFallback: { alignItems: "center", justifyContent: "center", backgroundColor: COLORS.violetTint },
  coinLetter: { fontSize: 18, fontWeight: "700", color: COLORS.violet },
  coinInfo: { flex: 1, marginRight: 8 },
  coinName: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  coinSymbol: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  priceBlock: { alignItems: "flex-end" },
  coinPrice: { fontSize: 16, fontWeight: "700", color: COLORS.text },
  pill: { marginTop: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: "600" },
  removeButton: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  emptyCard: {
    alignItems: "center",
    padding: 28,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text, marginTop: 8 },
  emptyHint: { fontSize: 13, color: COLORS.muted, marginTop: 4, textAlign: "center" },
});

export default WatchlistScreen;
