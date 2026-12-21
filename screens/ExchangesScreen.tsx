import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import ScreenHeader from "@/components/ScreenHeader";
import ErrorView from "@/components/ErrorView";
import LoadingView from "@/components/LoadingView";
import { COLORS, PAGE_PADDING, SHADOW, formatCompact } from "@/constants/ui";

type Exchange = {
  id: string;
  name: string;
  trust_score: number | null;
  image: string;
  market_url: string;
  trade_volume_24h_btc: number | null;
};

const ExchangesScreen = () => {
  const navigation = useNavigation<any>();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchExchanges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("https://api.coingecko.com/api/v3/exchanges");
      setExchanges(response.data.slice(0, 100)); // Limit to 100 exchanges
    } catch (err) {
      console.error(err);
      setError("Failed to fetch exchanges.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExchanges();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fetchExchanges, fadeAnim]);

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={fetchExchanges} />;

  const renderExchangeItem = ({ item, index }: { item: Exchange; index: number }) => {
    const volume = item.trade_volume_24h_btc ? `${formatCompact(item.trade_volume_24h_btc)} BTC` : "N/A";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("ExchangeDetailsScreen", { exchangeId: item.id })}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, rank ${index + 1}`}
        activeOpacity={0.9}
      >
        <Text style={styles.rank}>{index + 1}</Text>
        <Image
          source={{ uri: item.image }}
          style={styles.logo}
          onError={() => console.error(`Failed to load image for ${item.id}`)}
        />
        <View style={styles.details}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.volume}>24h volume {volume}</Text>
        </View>
        <View style={styles.trustPill}>
          <Text style={styles.trustText}>
            Trust {item.trust_score !== null ? item.trust_score : "N/A"}/10
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Exchanges"
        subtitle="Top 100 Crypto Exchanges"
        animation={require("../assets/lottie/exec.json")}
      />
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <FlatList
          data={exchanges}
          keyExtractor={(item) => item.id}
          renderItem={renderExchangeItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
    ...SHADOW,
  },
  rank: { width: 28, fontSize: 15, fontWeight: "700", color: COLORS.subtle, textAlign: "center" },
  logo: { width: 44, height: 44, borderRadius: 14, marginHorizontal: 10, backgroundColor: COLORS.input },
  details: { flex: 1, marginRight: 8 },
  name: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  volume: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  trustPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.violetTint,
  },
  trustText: { fontSize: 11, fontWeight: "600", color: COLORS.violet },
});

export default ExchangesScreen;
