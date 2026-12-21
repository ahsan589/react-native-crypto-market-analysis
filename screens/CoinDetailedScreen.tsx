import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types";
import ErrorView from "@/components/ErrorView";
import LoadingView from "@/components/LoadingView";
import { COLORS, PAGE_PADDING, SHADOW, formatCompact, formatPercent, formatUsd } from "@/constants/ui";

type Sentiment = "positive" | "negative" | "neutral";
type VotesState = { [key: string]: "up" | "down" };

const MAX_NEWS_ITEMS = 20;
const MAX_NEWS_PAGES = 10;
const MAX_WATCHLIST_COINS = 15;
const VOTES_KEY = "@crypto_news_votes";

const POSITIVE_KEYWORDS = [
  "bullish", "surge", "growth", "adopt", "positive", "rise", "approve", "gain",
  "success", "breakout", "innovation", "partnership", "launch", "milestone",
  "approval", "win", "solution", "advantage", "profit", "moon", "rally",
  "breakthrough", "all-time high", "ATH", "soar", "boom", "recovery",
];

const NEGATIVE_KEYWORDS = [
  "bearish", "drop", "crash", "scam", "hack", "ban", "negative", "loss", "fail",
  "warning", "alert", "risk", "volatility", "fraud", "sell-off", "plunge", "dip",
  "trouble", "issue", "delay", "lawsuit", "investigation", "FUD", "bankruptcy",
  "collapse", "correction", "retreat", "sink", "decline", "dump",
];

const SENTIMENT_STYLES = {
  positive: { bg: COLORS.buyTint, fg: COLORS.buy, label: "Positive" },
  negative: { bg: COLORS.sellTint, fg: COLORS.sell, label: "Negative" },
  neutral: { bg: COLORS.amberTint, fg: COLORS.amber, label: "Neutral" },
};

interface CoinDetails {
  name: string;
  symbol: string;
  market_data?: {
    current_price: { usd: number; btc: number };
    market_cap: { usd: number; btc: number };
    total_volume: { usd: number; btc: number };
    price_change_percentage_24h?: number;
  };
  image: { large?: string };
}

type RouteParams = { coinId: string };

type NewsItem = {
  id: string;
  guid: string;
  published_on: number;
  imageurl: string;
  title: string;
  url: string;
  body: string;
  tags: string;
  lang: string;
  upvotes: number;
  downvotes: number;
  categories: string;
  source_info: { name: string; img: string; lang: string };
  source: string;
};

const CoinDetailedScreen: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { coinId } = route.params as RouteParams;

  const [coinDetails, setCoinDetails] = useState<CoinDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [votes, setVotes] = useState<VotesState>({});
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isMounted = useRef(true);
  const isInWatchlist = watchlist.includes(coinId);
  const containerStyle = styles.screen;

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Looks through the latest headlines for ones that mention this coin (stops after a few pages)
  const fetchNews = useCallback(async (id: string) => {
    setNewsLoading(true);
    try {
      let collected: NewsItem[] = [];
      let lastTimestamp: number | undefined;

      for (let page = 0; page < MAX_NEWS_PAGES; page++) {
        const response = await axios.get("https://min-api.cryptocompare.com/data/v2/news/", {
          params: lastTimestamp ? { lTs: lastTimestamp } : {},
        });
        const data: NewsItem[] = Array.isArray(response.data?.Data) ? response.data.Data : [];
        if (data.length === 0) break;

        collected = [
          ...collected,
          ...data.filter((item) => item.title.toLowerCase().includes(id.toLowerCase())),
        ];
        if (collected.length >= MAX_NEWS_ITEMS) break;

        lastTimestamp = data[data.length - 1].published_on;
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (!isMounted.current) return;
      }

      if (isMounted.current) setNews(collected.slice(0, MAX_NEWS_ITEMS));
    } catch (err) {
      console.error("News fetch error:", err);
    } finally {
      if (isMounted.current) setNewsLoading(false);
    }
  }, []);

  const loadCoin = useCallback(async () => {
    setError(null);
    try {
      const [savedVotes, savedWatchlist] = await Promise.all([
        AsyncStorage.getItem(VOTES_KEY),
        AsyncStorage.getItem("watchlist"),
      ]);
      if (savedVotes) setVotes(JSON.parse(savedVotes));
      setWatchlist(savedWatchlist ? JSON.parse(savedWatchlist) : []);

      const response = await fetch(`https://api.coingecko.com/api/v3/coins/${coinId}`);
      const data = await response.json();
      if (!response.ok || !data?.id) {
        throw new Error("Could not load this coin. Please try again in a moment.");
      }

      if (!data.market_data) {
        data.market_data = {
          current_price: { usd: 0, btc: 0 },
          market_cap: { usd: 0, btc: 0 },
          total_volume: { usd: 0, btc: 0 },
          price_change_percentage_24h: 0,
        };
      }
      if (!isMounted.current) return;
      setCoinDetails(data);
      fetchNews(coinId);
    } catch (err) {
      if (isMounted.current) setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [coinId, fetchNews]);

  useEffect(() => {
    loadCoin();
  }, [loadCoin]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCoin();
    if (isMounted.current) setRefreshing(false);
  };

  const handleVote = async (id: string, type: "up" | "down") => {
    if (votes[id]) return;
    const newVotes = { ...votes, [id]: type };
    try {
      await AsyncStorage.setItem(VOTES_KEY, JSON.stringify(newVotes));
      setVotes(newVotes);
    } catch (e) {
      console.error("Vote save error:", e);
    }
  };

  const getSentiment = (item: NewsItem): Sentiment => {
    const content = `${item.title} ${item.body}`.toLowerCase();
    const positiveScore = POSITIVE_KEYWORDS.filter((w) => content.includes(w)).length;
    const negativeScore = NEGATIVE_KEYWORDS.filter((w) => content.includes(w)).length;
    const totalVotes = item.upvotes + item.downvotes;
    const voteRatio = totalVotes > 0 ? (item.upvotes - item.downvotes) / totalVotes : 0;
    const combinedScore = (positiveScore - negativeScore) * 0.7 + voteRatio * 0.3;

    if (combinedScore > 0.3) return "positive";
    if (combinedScore < -0.3) return "negative";
    return "neutral";
  };

  const toggleWatchlist = async () => {
    try {
      let updatedWatchlist: string[];
      if (isInWatchlist) {
        updatedWatchlist = watchlist.filter((id) => id !== coinId);
      } else {
        if (watchlist.length >= MAX_WATCHLIST_COINS) {
          Alert.alert("Limit Reached", "You can only add up to 15 coins to your watchlist.");
          return;
        }
        updatedWatchlist = [...watchlist, coinId];
      }

      await AsyncStorage.setItem("watchlist", JSON.stringify(updatedWatchlist));
      setWatchlist(updatedWatchlist);

      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.05, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    } catch (e) {
      console.error("Failed to update watchlist", e);
      Alert.alert("Watchlist", "Failed to update watchlist. Please try again.");
    }
  };

  const renderNewsItem = (item: NewsItem) => {
    const userVote = votes[item.id];
    const hasVoted = !!userVote;
    const displayedUpvotes = item.upvotes + (userVote === "up" ? 1 : 0);
    const displayedDownvotes = item.downvotes + (userVote === "down" ? 1 : 0);
    const sentiment = getSentiment({ ...item, upvotes: displayedUpvotes, downvotes: displayedDownvotes });
    const tone = SENTIMENT_STYLES[sentiment];

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.newsCard}
        onPress={() => navigation.navigate("NewsDetail", { item })}
        accessibilityRole="button"
        activeOpacity={0.9}
      >
        <Image source={{ uri: item.imageurl }} style={styles.newsImage} />
        <View style={styles.newsText}>
          <View style={[styles.sentimentPill, { backgroundColor: tone.bg }]}>
            <View style={[styles.sentimentDot, { backgroundColor: tone.fg }]} />
            <Text style={[styles.sentimentText, { color: tone.fg }]}>{tone.label}</Text>
          </View>
          <Text style={styles.newsTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.newsSource}>{item.source_info.name}</Text>

          <View style={styles.voteRow}>
            <TouchableOpacity
              style={styles.voteButton}
              onPress={() => handleVote(item.id, "up")}
              disabled={hasVoted}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Upvote"
            >
              <Ionicons
                name={userVote === "up" ? "thumbs-up" : "thumbs-up-outline"}
                size={16}
                color={userVote === "up" ? COLORS.buy : COLORS.subtle}
              />
              <Text style={[styles.voteCount, userVote === "up" && { color: COLORS.buy }]}>
                {displayedUpvotes}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.voteButton}
              onPress={() => handleVote(item.id, "down")}
              disabled={hasVoted}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Downvote"
            >
              <Ionicons
                name={userVote === "down" ? "thumbs-down" : "thumbs-down-outline"}
                size={16}
                color={userVote === "down" ? COLORS.sell : COLORS.subtle}
              />
              <Text style={[styles.voteCount, userVote === "down" && { color: COLORS.sell }]}>
                {displayedDownvotes}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) return <LoadingView />;
  if (error || !coinDetails) {
    return <ErrorView message={error ?? "Coin details not available."} onRetry={loadCoin} />;
  }

  const marketData = coinDetails.market_data;
  const change = marketData?.price_change_percentage_24h ?? 0;
  const isUp = change >= 0;
  const chartUrl = `https://s.tradingview.com/widgetembed/?symbol=${coinDetails.symbol.toUpperCase()}USD&interval=1D&hidesidetoolbar=1&theme=Light`;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={containerStyle}>
      <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Image source={{ uri: coinDetails.image?.large }} style={styles.coinImage} />
        <View style={styles.headerText}>
          <Text style={styles.title}>{coinDetails.name}</Text>
          <Text style={styles.subtitle}>{coinDetails.symbol.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.priceRow}>
          <View>
            <Text style={styles.label}>Current price</Text>
            <Text style={styles.price}>{formatUsd(marketData?.current_price?.usd ?? 0)}</Text>
          </View>
          {marketData?.price_change_percentage_24h !== undefined && (
            <View style={[styles.changePill, { backgroundColor: isUp ? COLORS.buyTint : COLORS.sellTint }]}>
              <Ionicons
                name={isUp ? "arrow-up" : "arrow-down"}
                size={12}
                color={isUp ? COLORS.buy : COLORS.sell}
              />
              <Text style={[styles.changeText, { color: isUp ? COLORS.buy : COLORS.sell }]}>
                {formatPercent(change)}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatCompact(marketData?.market_cap?.btc ?? 0)} BTC</Text>
            <Text style={styles.label}>Market cap</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatCompact(marketData?.total_volume?.btc ?? 0)} BTC</Text>
            <Text style={styles.label}>24h volume</Text>
          </View>
        </View>
      </View>

      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          onPress={toggleWatchlist}
          style={[styles.watchButton, isInWatchlist ? styles.watchButtonRemove : styles.watchButtonAdd]}
          accessibilityRole="button"
          activeOpacity={0.85}
        >
          <Ionicons
            name={isInWatchlist ? "star" : "star-outline"}
            size={18}
            color={isInWatchlist ? COLORS.sell : COLORS.ink}
          />
          <Text style={[styles.watchText, isInWatchlist && { color: COLORS.sell }]}>
            {isInWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
          </Text>
        </TouchableOpacity>
      </Animated.View>

      <View style={[styles.card, styles.chartCard]}>
        <Text style={styles.label}>{coinDetails.symbol.toUpperCase()} / USD</Text>
        <View style={styles.chart}>
          <WebView
            source={{ uri: chartUrl }}
            style={styles.webView}
            javaScriptEnabled
            domStorageEnabled
            nestedScrollEnabled
            startInLoadingState
            renderLoading={() => <ActivityIndicator style={styles.chartLoader} color={COLORS.violet} />}
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Related News</Text>
      {newsLoading ? (
        <ActivityIndicator size="small" color={COLORS.violet} />
      ) : news.length === 0 ? (
        <View style={styles.emptyNews}>
          <Text style={styles.emptyTitle}>No recent headlines</Text>
          <Text style={styles.emptyHint}>Nothing in the latest news mentions this coin yet.</Text>
        </View>
      ) : (
        news.map(renderNewsItem)
      )}
    </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: PAGE_PADDING, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  coinImage: { width: 56, height: 56, borderRadius: 28, marginRight: 14, backgroundColor: COLORS.surface },
  headerText: { flex: 1 },
  title: { fontSize: 24, fontWeight: "700", color: COLORS.text, letterSpacing: -0.2 },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 2 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 16,
    ...SHADOW,
  },
  priceRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  label: { fontSize: 12, color: COLORS.muted },
  price: { fontSize: 28, fontWeight: "700", color: COLORS.text, marginTop: 2 },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  changeText: { fontSize: 13, fontWeight: "600", marginLeft: 4 },
  statsRow: {
    flexDirection: "row",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stat: { flex: 1 },
  statValue: { fontSize: 15, fontWeight: "600", color: COLORS.text, marginBottom: 2 },
  watchButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    borderRadius: 14,
    marginBottom: 16,
  },
  watchButtonAdd: { backgroundColor: COLORS.accent },
  watchButtonRemove: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.sell },
  watchText: { fontSize: 15, fontWeight: "600", color: COLORS.ink, marginLeft: 8 },
  chartCard: { marginBottom: 24 },
  chart: { height: 260, borderRadius: 14, overflow: "hidden", marginTop: 12 },
  webView: { flex: 1, backgroundColor: "transparent" },
  chartLoader: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text, marginBottom: 12 },
  newsCard: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
    ...SHADOW,
  },
  newsImage: { width: 84, height: 84, borderRadius: 14, marginRight: 12, backgroundColor: COLORS.input },
  newsText: { flex: 1 },
  sentimentPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  sentimentDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  sentimentText: { fontSize: 11, fontWeight: "600" },
  newsTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text },
  newsSource: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  voteRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  voteButton: { flexDirection: "row", alignItems: "center", marginRight: 16 },
  voteCount: { fontSize: 12, fontWeight: "500", color: COLORS.subtle, marginLeft: 5 },
  emptyNews: {
    alignItems: "center",
    padding: 20,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text },
  emptyHint: { fontSize: 13, color: COLORS.muted, marginTop: 4, textAlign: "center" },
});

export default CoinDetailedScreen;
