// screens/DemiScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons"; // bare RN: use react-native-vector-icons/Ionicons instead
import CryptoItem from "@/components/CryptoItem";
import TradeForm from "@/components/TradeForm";
import PortfolioItem from "@/components/PortfolioItem";
import { COLORS, Crypto, SHADOW, formatUsd } from "@/constants/trading";

interface Holding {
  quantity: number;
  buyPrice?: number;
  entryPrice?: number;
  leverage?: number;
}

type Portfolio = Record<string, Holding>;
type TradeType = "spot" | "future";
type Page = "market" | "buy-sell" | "portfolio";

const API_URL =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false";
// Fallback with demo key when the public endpoint rate-limits (HTTP 429)
const API_URL_FALLBACK =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&x_cg_demo_api_key=CG-9ayLPTvWHfyQeHB9XuLXaGHb";
const REFRESH_INTERVAL_MS = 60000;
const INITIAL_BALANCE = 100000;
const EPSILON = 1e-8;

const getChartUrl = (symbol: string) =>
  `https://s.tradingview.com/widgetembed/?frameElementId=tradingview_76d87&symbol=${encodeURIComponent(
    symbol.toUpperCase() + "USD"
  )}&interval=1D&hidesidetoolbar=1&hidetoptoolbar=1&symboledit=1&saveimage=1&toolbarbg=F1F3F6&studies=[]&hideideas=1&theme=Light&style=1&timezone=Etc%2FUTC&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en`;

const BackButton = ({ onPress }: { onPress: () => void }) => (
  <TouchableOpacity
    style={styles.backButton}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Back to Market"
    activeOpacity={0.8}
  >
    <Ionicons name="arrow-back" size={18} color={COLORS.text} />
    <Text style={styles.backText}>Back to Market</Text>
  </TouchableOpacity>
);

const DemiScreen = () => {
  const [userBalance, setUserBalance] = useState(INITIAL_BALANCE);
  const [spotPortfolio, setSpotPortfolio] = useState<Portfolio>({});
  const [futurePortfolio, setFuturePortfolio] = useState<Portfolio>({});
  const [cryptoData, setCryptoData] = useState<Crypto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("market");
  const [amount, setAmount] = useState("");
  const [tradeType, setTradeType] = useState<TradeType>("spot");
  const [leverage, setLeverage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [storageLoaded, setStorageLoaded] = useState(false);

  const mountedRef = useRef(true);

  // Always read the selected coin from the latest prices, so the trade uses the live price
  const selectedCrypto = cryptoData.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load saved data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [balance, spot, future] = await Promise.all([
          AsyncStorage.getItem("userBalance"),
          AsyncStorage.getItem("spotPortfolio"),
          AsyncStorage.getItem("futurePortfolio"),
        ]);

        if (balance) {
          const parsed = parseFloat(balance);
          if (Number.isFinite(parsed)) setUserBalance(parsed);
        }
        if (spot) setSpotPortfolio(JSON.parse(spot));
        if (future) setFuturePortfolio(JSON.parse(future));
      } catch (e) {
        console.error("Error loading data:", e);
      } finally {
        setStorageLoaded(true);
      }
    };

    loadData();
  }, []);

  // Save data, but only after loading has finished so defaults never overwrite saved data
  useEffect(() => {
    if (!storageLoaded) return;

    AsyncStorage.multiSet([
      ["userBalance", userBalance.toString()],
      ["spotPortfolio", JSON.stringify(spotPortfolio)],
      ["futurePortfolio", JSON.stringify(futurePortfolio)],
    ]).catch((e) => console.error("Error saving data:", e));
  }, [storageLoaded, userBalance, spotPortfolio, futurePortfolio]);

  // Fetch prices
  const fetchCryptoData = useCallback(async () => {
    try {
      let response = await fetch(API_URL);
      // The public CoinGecko endpoint rate-limits aggressively; retry once on the demo-key endpoint
      if (response.status === 429) {
        response = await fetch(API_URL_FALLBACK);
      }
      if (!response.ok) {
        throw new Error(`CoinGecko returned ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response shape");
      }
      if (mountedRef.current) {
        setCryptoData(data as Crypto[]);
        setFetchError("");
      }
    } catch (e) {
      console.error("Error fetching crypto data:", e);
      if (mountedRef.current) {
        setFetchError(
          "Failed to fetch cryptocurrency data. Check your internet connection and try again."
        );
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  // Load prices on open, then refresh them every minute
  useEffect(() => {
    fetchCryptoData();
    const interval = setInterval(fetchCryptoData, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchCryptoData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCryptoData();
    if (mountedRef.current) setRefreshing(false);
  };

  const openTrade = (crypto: Crypto) => {
    setSelectedId(crypto.id);
    setAmount("");
    setCurrentPage("buy-sell");
  };

  // Handle trade submission
  const handleTradeSubmit = (action: "buy" | "sell") => {
    const numericAmount = parseFloat(amount);

    if (!Number.isFinite(numericAmount)) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    if (numericAmount <= 0) {
      Alert.alert("Invalid Amount", "Amount must be greater than 0.");
      return;
    }
    if (!selectedCrypto) {
      Alert.alert("Error", "No cryptocurrency selected.");
      return;
    }

    const { id, current_price } = selectedCrypto;
    const cost = numericAmount * current_price;
    const isSpot = tradeType === "spot";
    const setPortfolio = isSpot ? setSpotPortfolio : setFuturePortfolio;
    const holding = (isSpot ? spotPortfolio : futurePortfolio)[id];

    if (action === "buy") {
      if (cost > userBalance) {
        Alert.alert("Insufficient Balance", "You do not have enough funds to complete this trade.");
        return;
      }

      setUserBalance((prev) => prev - cost);
      setPortfolio((prev) => {
        const quantity = (prev[id]?.quantity ?? 0) + numericAmount;
        const updated: Holding = isSpot
          ? { quantity, buyPrice: (prev[id]?.buyPrice ?? 0) + cost }
          : { quantity, entryPrice: current_price, leverage };
        return { ...prev, [id]: updated };
      });
    } else {
      if (!holding || holding.quantity < numericAmount) {
        Alert.alert("Insufficient Holdings", "You do not have enough cryptocurrency to sell.");
        return;
      }

      const remaining = holding.quantity - numericAmount;

      setUserBalance((prev) => prev + cost);
      setPortfolio((prev) => {
        if (remaining <= EPSILON) {
          const { [id]: _removed, ...rest } = prev;
          return rest;
        }
        const updated: Holding = isSpot
          ? { quantity: remaining, buyPrice: (holding.buyPrice ?? 0) * (remaining / holding.quantity) }
          : { quantity: remaining, entryPrice: holding.entryPrice, leverage: holding.leverage };
        return { ...prev, [id]: updated };
      });
    }

    Alert.alert("Trade Successful", `${action === "buy" ? "Buy" : "Sell"} order executed successfully.`);
    setAmount("");
    setLeverage(1);
    setCurrentPage("market");
  };

  // Calculate total portfolio value
  const calculatePortfolioValue = (portfolio: Portfolio) =>
    Object.entries(portfolio).reduce((total, [cryptoId, data]) => {
      const crypto = cryptoData.find((c) => c.id === cryptoId);
      return crypto ? total + data.quantity * crypto.current_price * (data.leverage || 1) : total;
    }, 0);

  // ---------- Market ----------
  const renderMarketPage = () => (
    <ScrollView
      contentContainerStyle={styles.page}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>Crypto Trading Platform</Text>
      <Text style={styles.subtitle}>Trade spot and futures</Text>

      <View style={styles.tabs}>
        <View style={[styles.tab, styles.tabActive]}>
          <Text style={[styles.tabText, styles.tabTextActive]}>Market</Text>
        </View>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => setCurrentPage("portfolio")}
          accessibilityRole="button"
          accessibilityLabel="Open portfolio"
        >
          <Text style={styles.tabText}>Portfolio</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.balanceCard}>
        <View style={styles.balanceGlow} />
        <Text style={styles.balanceLabel}>Total balance</Text>
        <Text style={styles.balanceAmount}>{formatUsd(userBalance)}</Text>
        <View style={styles.fundsPill}>
          <Text style={styles.fundsText}>
            Available funds <Text style={styles.fundsBold}>{formatUsd(userBalance)}</Text>
          </Text>
        </View>
      </View>

      <View style={styles.segment}>
        {(["spot", "future"] as TradeType[]).map((type, index) => {
          const selected = tradeType === type;
          return (
            <TouchableOpacity
              key={type}
              style={[
                styles.segmentButton,
                index === 0 && styles.segmentGap,
                selected && styles.segmentActive,
              ]}
              onPress={() => setTradeType(type)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.segmentText, selected && styles.segmentTextActive]}>
                {type === "spot" ? "Spot" : "Future"}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Market</Text>
        <Text style={styles.sectionHint}>Top 100 by market cap</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.violet} style={styles.loader} />
      ) : cryptoData.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>{fetchError || "No market data yet."}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={onRefresh} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {fetchError ? <Text style={styles.staleText}>Prices may be out of date. Pull down to retry.</Text> : null}
          {cryptoData.map((crypto) => (
            <CryptoItem
              key={crypto.id}
              crypto={crypto}
              onBuy={() => openTrade(crypto)}
              onSell={() => openTrade(crypto)}
            />
          ))}
        </>
      )}
    </ScrollView>
  );

  // ---------- Buy / Sell ----------
  const renderBuySellPage = () => {
    if (!selectedCrypto) return null;

    return (
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton onPress={() => setCurrentPage("market")} />
        <Text style={[styles.title, styles.titleSpaced]}>
          {tradeType === "spot" ? "Spot" : "Future"} Trade
        </Text>
        <Text style={styles.subtitle}>
          {selectedCrypto.name} ({selectedCrypto.symbol.toUpperCase()})
        </Text>

        <View style={[styles.card, styles.priceCard]}>
          <View>
            <Text style={styles.smallLabel}>Price</Text>
            <Text style={styles.priceValue}>{formatUsd(selectedCrypto.current_price)}</Text>
          </View>
          <View style={styles.alignEnd}>
            <Text style={styles.smallLabel}>Market cap</Text>
            <Text style={styles.capValue}>${selectedCrypto.market_cap.toLocaleString()}</Text>
          </View>
        </View>

        <View style={[styles.card, styles.chartCard]}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>{selectedCrypto.symbol.toUpperCase()} / USD</Text>
            <View style={styles.intervalPill}>
              <Text style={styles.intervalText}>1D</Text>
            </View>
          </View>
          <View style={styles.chart}>
            <WebView
              source={{ uri: getChartUrl(selectedCrypto.symbol) }}
              style={styles.webview}
              javaScriptEnabled
              domStorageEnabled
              nestedScrollEnabled
              startInLoadingState
              renderLoading={() => (
                <ActivityIndicator style={styles.chartLoader} size="large" color={COLORS.violet} />
              )}
            />
          </View>
        </View>

        <TradeForm
          symbol={selectedCrypto.symbol}
          price={selectedCrypto.current_price}
          amount={amount}
          setAmount={setAmount}
          tradeType={tradeType}
          leverage={leverage}
          setLeverage={setLeverage}
          onSubmit={handleTradeSubmit}
        />
      </ScrollView>
    );
  };

  // ---------- Portfolio ----------
  const renderPortfolioPage = () => {
    const totalSpotValue = calculatePortfolioValue(spotPortfolio);
    const totalFutureValue = calculatePortfolioValue(futurePortfolio);

    const spotItems = Object.entries(spotPortfolio).map(([cryptoId, data]) => {
      const crypto = cryptoData.find((c) => c.id === cryptoId);
      if (!crypto) return null;
      return (
        <PortfolioItem
          key={cryptoId}
          crypto={crypto}
          quantity={data.quantity}
          currentValue={data.quantity * crypto.current_price}
        />
      );
    });

    const futureItems = Object.entries(futurePortfolio).map(([cryptoId, data]) => {
      const crypto = cryptoData.find((c) => c.id === cryptoId);
      if (!crypto) return null;
      return (
        <PortfolioItem
          key={cryptoId}
          crypto={crypto}
          quantity={data.quantity}
          currentValue={data.quantity * crypto.current_price * (data.leverage || 1)}
          leverage={data.leverage}
        />
      );
    });

    return (
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <BackButton onPress={() => setCurrentPage("market")} />
        <Text style={[styles.title, styles.titleSpaced]}>Portfolio</Text>

        <View style={styles.balanceCard}>
          <View style={styles.balanceGlow} />
          <Text style={styles.balanceLabel}>Balance</Text>
          <Text style={styles.balanceAmountOnly}>{formatUsd(userBalance)}</Text>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Spot Holdings</Text>
          <Text style={styles.sectionHint}>
            Total spot value <Text style={styles.sectionHintBold}>{formatUsd(totalSpotValue)}</Text>
          </Text>
        </View>
        {spotItems.some(Boolean) ? (
          spotItems
        ) : (
          <View style={styles.emptyDashed}>
            <Text style={styles.emptyTitle}>No spot holdings yet</Text>
            <Text style={styles.emptyHint}>Buy a coin from the Market tab.</Text>
          </View>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Future Holdings</Text>
          <Text style={styles.sectionHint}>
            Total future value <Text style={styles.sectionHintBold}>{formatUsd(totalFutureValue)}</Text>
          </Text>
        </View>
        {futureItems.some(Boolean) ? (
          futureItems
        ) : (
          <View style={styles.emptyDashed}>
            <Text style={styles.emptyTitle}>No future positions yet</Text>
            <Text style={styles.emptyHint}>Open one from the Market tab.</Text>
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {currentPage === "market" && renderMarketPage()}
      {currentPage === "buy-sell" && renderBuySellPage()}
      {currentPage === "portfolio" && renderPortfolioPage()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  page: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },

  // Titles
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  titleSpaced: {
    fontSize: 24,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
  },

  // Tabs
  tabs: {
    flexDirection: "row",
    marginTop: 16,
    padding: 4,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    backgroundColor: COLORS.text,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },

  // Balance card (violet base with a teal glow, no gradient library needed)
  balanceCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: COLORS.violet,
  },
  balanceGlow: {
    position: "absolute",
    right: -70,
    bottom: -100,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(14, 116, 144, 0.75)",
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  balanceAmount: {
    fontSize: 34,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 4,
    marginBottom: 14,
  },
  balanceAmountOnly: {
    fontSize: 34,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 4,
  },
  fundsPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(11, 14, 26, 0.45)",
  },
  fundsText: {
    fontSize: 12,
    color: "#FFFFFF",
  },
  fundsBold: {
    fontWeight: "700",
  },

  // Spot / Future switch
  segment: {
    flexDirection: "row",
    marginTop: 16,
  },
  segmentButton: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  segmentGap: {
    marginRight: 8,
  },
  segmentActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
  },
  segmentTextActive: {
    color: COLORS.ink,
  },

  // Sections
  sectionRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 12,
    color: COLORS.muted,
  },
  sectionHintBold: {
    fontWeight: "700",
    color: COLORS.text,
  },
  loader: {
    marginTop: 24,
  },
  staleText: {
    fontSize: 12,
    color: COLORS.sell,
    marginBottom: 12,
  },

  // Empty and error states
  emptyCard: {
    alignItems: "center",
    padding: 20,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyDashed: {
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
    textAlign: "center",
  },
  emptyHint: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
  },
  retryButton: {
    height: 44,
    paddingHorizontal: 20,
    marginTop: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.accent,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
  },

  // Back button
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    height: 44,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },

  // Trade page cards
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  priceCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    padding: 16,
    marginTop: 16,
  },
  alignEnd: {
    alignItems: "flex-end",
  },
  smallLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  priceValue: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 2,
  },
  capValue: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 2,
  },
  chartCard: {
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.muted,
  },
  intervalPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.violetTint,
  },
  intervalText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.violet,
  },
  chart: {
    height: 300,
    borderRadius: 14,
    overflow: "hidden",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  chartLoader: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
});

export default DemiScreen;
