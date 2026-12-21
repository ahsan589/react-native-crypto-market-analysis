import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import axios from "axios";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "../types";
import ScreenHeader from "@/components/ScreenHeader";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LoadingView from "@/components/LoadingView";
import { COLORS, PAGE_PADDING, SHADOW, formatCompact, formatPercent, formatUsd } from "@/constants/ui";

type MarketScreenNavigationProp = StackNavigationProp<RootStackParamList, "Market">;

type Crypto = {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  market_cap_rank: number;
  price_change_percentage_24h: number;
  market_cap: number;
  image: string;
};

const PAGES = 3; // 3 pages x 250 coins

const MarketScreen = () => {
  const insets = useSafeAreaInsets();
  const containerStyle = [
    { flex: 1, backgroundColor: COLORS.background, paddingTop: insets.top, paddingBottom: insets.bottom },
    styles.screen,
  ];
  const [cryptos, setCryptos] = useState<Crypto[]>([]);
  const [searchText, setSearchText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const navigation = useNavigation<MarketScreenNavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const fetchData = async () => {
      try {
        let allData: Crypto[] = [];
        for (let page = 1; page <= PAGES; page++) {
          const response = await axios.get("https://api.coingecko.com/api/v3/coins/markets", {
            params: { vs_currency: "usd", order: "market_cap_desc", per_page: 250, page },
          });
          allData = [...allData, ...response.data];
        }
        setCryptos(allData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const filteredCryptos = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return cryptos;
    return cryptos.filter(
      (crypto) =>
        crypto.name.toLowerCase().includes(query) || crypto.symbol.toLowerCase().includes(query)
    );
  }, [cryptos, searchText]);

  if (loading) return <LoadingView />;

  const renderItem = ({ item }: { item: Crypto }) => {
    const change = item.price_change_percentage_24h;
    const isUp = (change ?? 0) >= 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("CoinDetailedScreen", { coinId: item.id })}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatUsd(item.current_price)}`}
        activeOpacity={0.9}
      >
        <Image source={{ uri: item.image }} style={styles.image} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>{item.market_cap_rank}</Text>
            </View>
            <Text style={styles.symbol}>{item.symbol.toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.right}>
          <Text style={styles.price}>{formatUsd(item.current_price)}</Text>
          <View style={[styles.pill, { backgroundColor: isUp ? COLORS.buyTint : COLORS.sellTint }]}>
            <Text style={[styles.pillText, { color: isUp ? COLORS.buy : COLORS.sell }]}>
              {formatPercent(change)}
            </Text>
          </View>
          <Text style={styles.marketCap}>MCap {formatCompact(item.market_cap)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Search & Filter"
        subtitle="Explore the latest cryptocurrency prices"
        animation={require("../assets/lottie/serc.json")}
      />

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={COLORS.subtle} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or symbol..."
          placeholderTextColor={COLORS.subtle}
          value={searchText}
          onChangeText={setSearchText}
          autoCorrect={false}
          accessibilityLabel="Search coins"
        />
        {searchText ? (
          <TouchableOpacity
            onPress={() => setSearchText("")}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={20} color={COLORS.subtle} />
          </TouchableOpacity>
        ) : null}
      </View>

      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <FlatList
          data={filteredCryptos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No coins found</Text>
              <Text style={styles.emptyHint}>Try a different name or symbol.</Text>
            </View>
          }
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    marginHorizontal: PAGE_PADDING,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16, color: COLORS.text, padding: 0 },
  listContent: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
    ...SHADOW,
  },
  image: { width: 44, height: 44, borderRadius: 22, marginRight: 12, backgroundColor: COLORS.input },
  info: { flex: 1, marginRight: 8 },
  name: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 3 },
  rankBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginRight: 6,
    backgroundColor: COLORS.violetTint,
  },
  rankText: { fontSize: 11, fontWeight: "700", color: COLORS.violet },
  symbol: { fontSize: 13, fontWeight: "500", color: COLORS.muted },
  right: { alignItems: "flex-end" },
  price: { fontSize: 16, fontWeight: "700", color: COLORS.text },
  pill: { marginTop: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: "600" },
  marketCap: { fontSize: 11, color: COLORS.muted, marginTop: 3 },
  emptyCard: {
    alignItems: "center",
    marginTop: 24,
    padding: 24,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text },
  emptyHint: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
});

export default MarketScreen;
