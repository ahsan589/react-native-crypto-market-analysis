import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import LottieView from "lottie-react-native";
import { RootStackParamList } from "../types";
import { getMarketData } from "../services/requests";
const image1 = require("../assets/images/image1.jpg");
const image2 = require("../assets/images/image2.jpg");
const image3 = require("../assets/images/image3.jpg");
const image4 = require("../assets/images/image4.jpg");
const image5 = require("../assets/images/bit.webp");
const image6 = require("../assets/images/image6.jpg");
const image7 = require("../assets/images/tt.jpg");
const image8 = require("../assets/images/bin.jpg");
const image9 = require("../assets/images/bii.jpg");

const slides = [image1, image2, image3, image4, image6, image7, image8, image9, image5];

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const H_PADDING = 20;
const CARD_GAP = 12;
const SLIDER_WIDTH = SCREEN_WIDTH - H_PADDING * 2;
const SLIDER_HEIGHT = 190;
const GRID_CARD_WIDTH = (SLIDER_WIDTH - CARD_GAP) / 2;
const TICKER_GAP = 12;
const TICKER_WIDTH = (SLIDER_WIDTH - TICKER_GAP * 2) / 3;
const SLIDE_INTERVAL = 3500;

// TODO: set this to the route name of your crypto list screen (the one that renders CryptoScreen).
const MARKETS_ROUTE = "Market";

const COLORS = {
  background: "#F4F6FB",
  surface: "#FFFFFF",
  border: "rgba(15, 23, 42, 0.08)",
  text: "#0F172A",
  muted: "#475569",
  subtle: "#64748B",
  accent: "#22D3EE",
  ink: "#0B0E1A",
  up: "#047857",
  upTint: "rgba(16, 185, 129, 0.14)",
  down: "#B91C1C",
  downTint: "rgba(239, 68, 68, 0.12)",
};

type Coin = {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  image: string;
};

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, "HomeScreen">;

type Feature = {
  key: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  tint: string;
  onPress: () => void;
};

// ---------- helpers ----------

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const formatPrice = (value: number) => {
  if (value == null || isNaN(value)) return "-";
  if (value >= 1) {
    return "$" + value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  return "$" + value.toFixed(4);
};

const formatPercent = (value: number) => {
  if (value == null || isNaN(value)) return "0.0%";
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
};

const isUp = (value: number) => (value ?? 0) >= 0;

// ---------- small components ----------

const CoinLogo = ({ coin, size }: { coin: Coin; size: number }) => {
  const [failed, setFailed] = useState(false);
  const radius = size * 0.35;

  if (!coin.image || failed) {
    return (
      <View
        style={[
          styles.logoFallback,
          { width: size, height: size, borderRadius: radius },
        ]}
      >
        <Text style={styles.logoFallbackText}>
          {(coin.symbol || "?").slice(0, 1).toUpperCase()}
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: coin.image }}
      style={{ width: size, height: size, borderRadius: radius }}
      onError={() => setFailed(true)}
    />
  );
};

const ChangePill = ({ value }: { value: number }) => {
  const up = isUp(value);
  return (
    <View style={[styles.pill, { backgroundColor: up ? COLORS.upTint : COLORS.downTint }]}>
      <Text style={[styles.pillText, { color: up ? COLORS.up : COLORS.down }]}>
        {formatPercent(value)}
      </Text>
    </View>
  );
};

// ---------- screen ----------

const HomeScreen = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const sliderRef = useRef<ScrollView>(null);
  const indexRef = useRef(0);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadMarket = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const response = await getMarketData(1);
      setCoins(response || []);
      setError(false);
    } catch (e) {
      console.error("Error loading market data:", e);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Cards fade in once when the screen opens
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    loadMarket();

    // Auto-advance the featured slider
    const timer = setInterval(() => {
      const next = (indexRef.current + 1) % slides.length;
      sliderRef.current?.scrollTo({ x: next * SLIDER_WIDTH, animated: next !== 0 });
      indexRef.current = next;
      setCurrentIndex(next);
    }, SLIDE_INTERVAL);

    return () => clearInterval(timer);
  }, [fadeAnim, loadMarket]);

  // Keeps the dots in sync when the user swipes the slider by hand
  const onSlideEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / SLIDER_WIDTH);
    indexRef.current = next;
    setCurrentIndex(next);
  };

  // Everything below is derived from the same list CryptoScreen uses
  const market = useMemo(() => {
    const valid = coins.filter((c) => typeof c.price_change_percentage_24h === "number");
    const byCap = [...coins].sort((a, b) => (b.market_cap ?? 0) - (a.market_cap ?? 0));
    const byChange = [...valid].sort(
      (a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h
    );
    const upCount = valid.filter((c) => c.price_change_percentage_24h >= 0).length;
    return {
      ticker: byCap.slice(0, 3),
      movers: byChange.filter((c) => c.price_change_percentage_24h > 0).slice(0, 3),
      topGainer: byChange[0],
      topLoser: byChange[byChange.length - 1],
      total: valid.length,
      upCount,
      downCount: valid.length - upCount,
    };
  }, [coins]);

  const openMarkets = () => navigation.navigate(MARKETS_ROUTE as never);

  const features: Feature[] = [
    {
      key: "alerts",
      title: "Price Alerts",
      description: "Get notified on price changes and set alerts.",
      icon: "notifications-outline",
      color: "#B45309",
      tint: "rgba(245, 158, 11, 0.15)",
      onPress: () => navigation.navigate("PriceAlert"),
    },
    {
      key: "exchanges",
      title: "Exchanges",
      description: "Exchange details like volume, Trust Rate, history, etc.",
      icon: "swap-horizontal-outline",
      color: "#0E7490",
      tint: "rgba(6, 182, 212, 0.15)",
      onPress: () => navigation.navigate("ExchangesScreen"),
    },
    {
      key: "videos",
      title: "Crypto Videos",
      description: "Watch beginner-friendly crypto videos and tutorials.",
      icon: "play-circle-outline",
      color: "#BE185D",
      tint: "rgba(236, 72, 153, 0.12)",
      onPress: () => navigation.navigate("VideoScreen"),
    },
    {
      key: "news",
      title: "Crypto News",
      description: "Stay updated with the latest cryptocurrency news.",
      icon: "newspaper-outline",
      color: "#047857",
      tint: "rgba(16, 185, 129, 0.15)",
      onPress: () => navigation.navigate("News"),
    },
  ];

  const hasData = market.total > 0;
  const upShare = hasData ? (market.upCount / market.total) * 100 : 0;

  return (
   <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadMarket(true)}
          tintColor={COLORS.accent}
          colors={[COLORS.accent]}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.logoTile}>
            <LottieView
              source={require("../assets/lottie/animation.json")}
              autoPlay
              loop
              style={styles.lottie}
            />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.title}>Cryptoassets</Text>
          </View>
          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => navigation.navigate("PriceAlert")}
            accessibilityRole="button"
            accessibilityLabel="Price alerts"
            activeOpacity={0.8}
          >
            <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>

      {/* Market ticker (top 3 by market cap) */}
      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, styles.sectionTitleFlex]}>Market</Text>
        <Text style={styles.sectionMeta}>24h change</Text>
      </View>

      {loading && !hasData ? (
        <View style={styles.statusBox}>
          <ActivityIndicator color={COLORS.accent} />
        </View>
      ) : error && !hasData ? (
        <TouchableOpacity
          style={styles.statusBox}
          onPress={() => loadMarket()}
          accessibilityRole="button"
          accessibilityLabel="Retry loading market data"
        >
          <Text style={styles.statusTitle}>Couldn't load market data</Text>
          <Text style={styles.statusHint}>Tap to try again</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.tickerRow}>
          {market.ticker.map((coin, i) => (
            <View
              key={coin.id}
              style={[styles.tickerCard, i < market.ticker.length - 1 && { marginRight: TICKER_GAP }]}
            >
              <View style={styles.tickerTop}>
                <CoinLogo coin={coin} size={24} />
                <Text style={styles.tickerSymbol} numberOfLines={1}>
                  {coin.symbol.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.tickerPrice} numberOfLines={1} adjustsFontSizeToFit>
                {formatPrice(coin.current_price)}
              </Text>
              <ChangePill value={coin.price_change_percentage_24h} />
            </View>
          ))}
        </View>
      )}

      {/* Featured slider */}
      <View style={styles.slider}>
        <ScrollView
          ref={sliderRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onSlideEnd}
        >
          {slides.map((image, index) => (
            <Image key={index} source={image} style={styles.slideImage} />
          ))}
        </ScrollView>

        <View style={styles.sliderScrim} pointerEvents="none" />

        <View style={styles.sliderTopRow} pointerEvents="none">
          <View style={styles.featuredPill}>
            <Text style={styles.featuredText}>Featured</Text>
          </View>
          <View style={styles.dots}>
            {slides.map((_, index) => (
              <View
                key={index}
                style={[styles.dot, index === currentIndex && styles.dotActive]}
              />
            ))}
          </View>
        </View>

        <View style={styles.sliderTitleWrap} pointerEvents="none">
          <Text style={styles.sliderTitle}>Track, learn and predict the market</Text>
        </View>
      </View>

      <Animated.View style={{ opacity: fadeAnim }}>
        {/* Market pulse */}
        {hasData && (
          <View style={styles.pulseCard}>
            <Text style={styles.pulseLabel}>Market pulse</Text>
            <Text style={styles.pulseTitle}>
              {market.upCount} of {market.total} coins up
            </Text>

            <View style={styles.pulseBar}>
              <View style={{ width: `${upShare}%`, backgroundColor: "#10B981" }} />
              <View style={{ flex: 1, backgroundColor: "#EF4444" }} />
            </View>
            <View style={styles.pulseLegend}>
              <Text style={styles.pulseLegendText}>
                {market.upCount} up · {market.downCount} down
              </Text>
              <Text style={styles.pulseLegendText}>Last 24h</Text>
            </View>

            <View style={styles.pulseRow}>
              {market.topGainer && (
                <View style={[styles.pulseBox, { backgroundColor: "rgba(16, 185, 129, 0.1)", marginRight: 8 }]}>
                  <Text style={styles.pulseBoxLabel}>Top gainer</Text>
                  <Text style={styles.pulseBoxValue}>
                    {market.topGainer.symbol.toUpperCase()}{" "}
                    <Text style={{ color: COLORS.up }}>
                      {formatPercent(market.topGainer.price_change_percentage_24h)}
                    </Text>
                  </Text>
                </View>
              )}
              {market.topLoser && (
                <View style={[styles.pulseBox, { backgroundColor: "rgba(239, 68, 68, 0.08)" }]}>
                  <Text style={styles.pulseBoxLabel}>Top loser</Text>
                  <Text style={styles.pulseBoxValue}>
                    {market.topLoser.symbol.toUpperCase()}{" "}
                    <Text style={{ color: COLORS.down }}>
                      {formatPercent(market.topLoser.price_change_percentage_24h)}
                    </Text>
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Top movers */}
        {market.movers.length > 0 && (
          <>
            <View style={[styles.sectionRow, { marginTop: 28 }]}>
              <Text style={[styles.sectionTitle, styles.sectionTitleFlex]}>Top movers</Text>
              <TouchableOpacity
                onPress={openMarkets}
                accessibilityRole="button"
                accessibilityLabel="See all coins"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.moversCard}>
              {market.movers.map((coin, i) => (
                <TouchableOpacity
                  key={coin.id}
                  style={[styles.moverRow, i < market.movers.length - 1 && styles.moverDivider]}
                  onPress={openMarkets}
                  accessibilityRole="button"
                  accessibilityLabel={`${coin.name}, ${formatPrice(coin.current_price)}`}
                  activeOpacity={0.7}
                >
                  <CoinLogo coin={coin} size={40} />
                  <View style={styles.moverText}>
                    <Text style={styles.moverName} numberOfLines={1}>{coin.name}</Text>
                    <Text style={styles.moverSymbol}>{coin.symbol.toUpperCase()}</Text>
                  </View>
                  <View style={styles.moverRight}>
                    <Text style={styles.moverPrice}>{formatPrice(coin.current_price)}</Text>
                    <ChangePill value={coin.price_change_percentage_24h} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <Text style={[styles.sectionTitle, { marginTop: 28, marginBottom: 14, marginHorizontal: H_PADDING }]}>
          Explore
        </Text>

        {/* AI Price Predictor */}
        <TouchableOpacity
          style={styles.predictorCard}
          onPress={() => navigation.navigate("CryptoPricePredictor")}
          accessibilityRole="button"
          accessibilityLabel="AI Crypto Price Predictor"
          activeOpacity={0.9}
        >
          <Ionicons
            name="sparkles"
            size={120}
            color="#0E7490"
            style={styles.predictorBgIcon}
          />
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI-POWERED</Text>
          </View>
          <Text style={styles.predictorTitle}>AI Crypto Price Predictor</Text>
          <Text style={styles.predictorDescription}>
            Predict future cryptocurrency prices with AI-powered analysis.
          </Text>
          <View style={styles.predictorArrow}>
            <Ionicons
              name="arrow-forward"
              size={20}
              color={COLORS.ink}
              style={styles.arrowTilt}
            />
          </View>
        </TouchableOpacity>

        {/* Feature grid */}
        <View style={styles.grid}>
          {features.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={styles.card}
              onPress={item.onPress}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              activeOpacity={0.85}
            >
              <View style={[styles.tile, { backgroundColor: item.tint }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDescription}>{item.description}</Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={COLORS.subtle}
                style={styles.cardArrow}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.footer}>
          Market data is for information only, not financial advice.
        </Text>
      </Animated.View>
      </ScrollView>
    </View>
  );
};

const shadow = {
  shadowColor: "#0F172A",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.06,
  shadowRadius: 12,
  elevation: 2,
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingTop: 20,
    paddingBottom: 40,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: H_PADDING,
  },
  logoTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginRight: 12,
  },
  lottie: {
    width: 48,
    height: 48,
  },
  headerText: {
    flex: 1,
  },
  greeting: {
    fontSize: 12,
    color: COLORS.muted,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
  },

  // Section headings
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 10,
    marginHorizontal: H_PADDING,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
  },
  sectionTitleFlex: {
    flex: 1,
  },
  sectionMeta: {
    fontSize: 12,
    color: COLORS.muted,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0E7490",
  },

  // Ticker
  tickerRow: {
    flexDirection: "row",
    marginHorizontal: H_PADDING,
  },
  tickerCard: {
    width: TICKER_WIDTH,
    padding: 12,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...shadow,
  },
  tickerTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  tickerSymbol: {
    flex: 1,
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.muted,
  },
  tickerPrice: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 8,
    marginBottom: 6,
  },
  statusBox: {
    height: 92,
    marginHorizontal: H_PADDING,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },
  statusHint: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },

  // Shared pill + logo fallback
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  logoFallback: {
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoFallbackText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0E7490",
  },

  // Slider
  slider: {
    width: SLIDER_WIDTH,
    height: SLIDER_HEIGHT,
    alignSelf: "center",
    marginTop: 20,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: "#5B21B6",
  },
  slideImage: {
    width: SLIDER_WIDTH,
    height: SLIDER_HEIGHT,
    resizeMode: "cover",
  },
  sliderScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30, 20, 80, 0.45)",
  },
  sliderTopRow: {
    position: "absolute",
    top: 18,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  featuredPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(11, 14, 26, 0.55)",
  },
  featuredText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FFFFFF",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 5,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  dotActive: {
    width: 20,
    backgroundColor: "#FFFFFF",
  },
  sliderTitleWrap: {
    position: "absolute",
    left: 18,
    bottom: 18,
    width: 240,
  },
  sliderTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  // Market pulse
  pulseCard: {
    marginTop: 20,
    marginHorizontal: H_PADDING,
    padding: 16,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...shadow,
  },
  pulseLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.muted,
  },
  pulseTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 2,
  },
  pulseBar: {
    flexDirection: "row",
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 12,
    marginBottom: 8,
  },
  pulseLegend: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pulseLegendText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  pulseRow: {
    flexDirection: "row",
    marginTop: 12,
  },
  pulseBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  pulseBoxLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },
  pulseBoxValue: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 2,
  },

  // Top movers
  moversCard: {
    marginHorizontal: H_PADDING,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...shadow,
  },
  moverRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  moverDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  moverText: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  moverName: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
  },
  moverSymbol: {
    fontSize: 12,
    color: COLORS.muted,
  },
  moverRight: {
    alignItems: "flex-end",
  },
  moverPrice: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 4,
  },

  // Explore
  predictorCard: {
    marginHorizontal: H_PADDING,
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#EDE9FE",
    borderWidth: 1,
    borderColor: "rgba(14, 116, 144, 0.25)",
    overflow: "hidden",
    ...shadow,
  },
  predictorBgIcon: {
    position: "absolute",
    top: -10,
    right: -10,
    opacity: 0.18,
  },
  aiBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.accent,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: COLORS.ink,
  },
  predictorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 6,
  },
  predictorDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
    maxWidth: 240,
  },
  predictorArrow: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowTilt: {
    transform: [{ rotate: "-45deg" }],
  },

  // Grid
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginHorizontal: H_PADDING,
    marginTop: CARD_GAP,
  },
  card: {
    width: GRID_CARD_WIDTH,
    minHeight: 176,
    padding: 16,
    marginBottom: CARD_GAP,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...shadow,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.muted,
  },
  cardArrow: {
    position: "absolute",
    top: 16,
    right: 16,
    transform: [{ rotate: "-45deg" }],
  },

  footer: {
    textAlign: "center",
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 8,
    marginHorizontal: H_PADDING,
  },
});

export default HomeScreen;
