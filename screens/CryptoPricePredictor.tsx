import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import axios from "axios";
import LottieView from "lottie-react-native";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "@/components/ScreenHeader";
import { COLORS, PAGE_PADDING, SHADOW, formatPercent, formatUsd } from "@/constants/ui";

// The loading screen stays up at least this long, and longer if the real data fetch takes more time.
// Raise it if you want a longer wait; it only paces the checklist, no extra work happens behind it.
const MIN_LOADING_MS = 4000;

type IconName = keyof typeof Ionicons.glyphMap;
type Signal = "buy" | "hold" | "sell";
type RiskLevel = "low" | "medium" | "high";

interface MarketCoin {
  id: string;
  name: string;
  symbol: string;
  image?: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
  high_24h?: number | null;
  low_24h?: number | null;
  ath_change_percentage?: number | null;
  market_cap?: number | null;
  total_volume?: number | null;
  market_cap_rank?: number | null;
}

interface Analysis {
  coin: MarketCoin;
  estimate: number;
  estimateChange: number;
  signal: Signal;
  signalReason: string;
  risk: RiskLevel;
  volatility: number | null;
  rangePct: number | null;
  momentum: { label: string; value: number | null }[];
  hasHistory: boolean;
}

const STEPS = [
  "Fetching 30-day prices",
  "Measuring volatility",
  "Scoring momentum",
  "Building your estimate",
];

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

// Standard deviation of daily returns, in percent
const dailyVolatility = (prices: number[]): number | null => {
  if (prices.length < 3) return null;
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0) returns.push((prices[i] / prices[i - 1] - 1) * 100);
  }
  if (returns.length < 2) return null;
  const mean = average(returns);
  const variance = average(returns.map((r) => (r - mean) ** 2));
  return Math.sqrt(variance);
};

const movingAverage = (prices: number[], days: number): number | null =>
  prices.length >= days ? average(prices.slice(-days)) : null;

// Turns market data (and 30-day history when available) into the estimate, risk level and signal
const buildAnalysis = (coin: MarketCoin, prices: number[] | null): Analysis => {
  if (!Number.isFinite(coin.current_price)) {
    throw new Error("Price data is unavailable for this cryptocurrency. Please try again later.");
  }

  // Estimate: compounds the latest 24h change for 7 days
  const h24 = coin.price_change_percentage_24h ?? 0;
  const dailyMultiplier = 1 + h24 / 100;
  if (!Number.isFinite(dailyMultiplier) || dailyMultiplier <= 0) {
    throw new Error("A price estimate is unavailable for this market data.");
  }
  const estimate = coin.current_price * Math.pow(dailyMultiplier, 7);
  if (!Number.isFinite(estimate)) {
    throw new Error("A price estimate is unavailable for this market data.");
  }

  const h1 = coin.price_change_percentage_1h_in_currency ?? null;
  const d7 = coin.price_change_percentage_7d_in_currency ?? null;
  const d30 = coin.price_change_percentage_30d_in_currency ?? null;
  const volatility = prices ? dailyVolatility(prices) : null;
  const sma7 = prices ? movingAverage(prices, 7) : null;
  const sma30 = prices ? movingAverage(prices, 30) : null;

  const rangePct =
    coin.high_24h && coin.low_24h && coin.current_price > 0
      ? ((coin.high_24h - coin.low_24h) / coin.current_price) * 100
      : null;

  // Signal: weighted vote of the price changes plus the 7-day vs 30-day average
  const votes: { value: number | null; weight: number }[] = [
    { value: h1, weight: 0.5 },
    { value: h24, weight: 1 },
    { value: d7, weight: 1.5 },
    { value: d30, weight: 1.5 },
  ];
  let score = 0;
  let weight = 0;
  votes.forEach(({ value, weight: w }) => {
    if (typeof value === "number") {
      score += Math.sign(value) * w;
      weight += w;
    }
  });
  if (sma7 !== null && sma30 !== null) {
    score += (sma7 > sma30 ? 1 : sma7 < sma30 ? -1 : 0) * 1.5;
    weight += 1.5;
  }
  const ratio = weight > 0 ? score / weight : 0;
  const signal: Signal = ratio >= 0.5 ? "buy" : ratio <= -0.5 ? "sell" : "hold";
  const signalReason =
    signal === "buy"
      ? "Price is rising across most timeframes, and the short-term average is above the longer one."
      : signal === "sell"
      ? "Price is falling across most timeframes, and the short-term average is below the longer one."
      : "Trends across timeframes disagree, so the signal stays neutral.";

  // Risk: volatility, 24h range and market cap rank, each scored 0 (low) to 2 (high)
  const riskScores: number[] = [];
  if (volatility !== null) riskScores.push(volatility < 2 ? 0 : volatility < 4 ? 1 : 2);
  if (rangePct !== null) riskScores.push(rangePct < 3 ? 0 : rangePct < 7 ? 1 : 2);
  const rank = coin.market_cap_rank;
  riskScores.push(rank && rank <= 20 ? 0 : rank && rank <= 100 ? 1 : 2);
  const riskAverage = average(riskScores);
  const risk: RiskLevel = riskAverage < 0.7 ? "low" : riskAverage < 1.4 ? "medium" : "high";

  return {
    coin,
    estimate,
    estimateChange: (estimate / coin.current_price - 1) * 100,
    signal,
    signalReason,
    risk,
    volatility,
    rangePct,
    momentum: [
      { label: "1 hour", value: h1 },
      { label: "24 hours", value: coin.price_change_percentage_24h },
      { label: "7 days", value: d7 },
      { label: "30 days", value: d30 },
    ],
    hasHistory: prices !== null,
  };
};

const RISK_STYLES = {
  low: { label: "Low", color: COLORS.buy, tint: COLORS.buyTint },
  medium: { label: "Medium", color: COLORS.amber, tint: COLORS.amberTint },
  high: { label: "High", color: COLORS.sell, tint: COLORS.sellTint },
};

const MOMENTUM_SCALE = 20; // a bar fills its half of the track at a ±20% move

const CryptoPricePredictor = () => {
  const [selectedCrypto, setSelectedCrypto] = useState<string>("bitcoin");
  const [cryptoList, setCryptoList] = useState<MarketCoin[]>([]);
  const [filteredCryptoList, setFilteredCryptoList] = useState<MarketCoin[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [fetchingCoins, setFetchingCoins] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [step, setStep] = useState<number>(0);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const fetchCryptoList = async () => {
      try {
        const response = await axios.get<MarketCoin[]>("https://api.coingecko.com/api/v3/coins/markets", {
          params: {
            vs_currency: "usd",
            order: "market_cap_desc",
            per_page: 100,
            page: 1,
            price_change_percentage: "1h,24h,7d,30d",
          },
          timeout: 15000,
        });
        setCryptoList(response.data);
        setFilteredCryptoList(response.data);
      } catch (e) {
        console.error("API Error:", e);
        setError("Failed to fetch cryptocurrency list. Please try again later.");
      } finally {
        setFetchingCoins(false);
      }
    };

    fetchCryptoList();
    return () => abortRef.current?.abort();
  }, []);

  // Filter by name or symbol, and pick the first match so the button always has a coin to use
  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      setFilteredCryptoList(cryptoList);
      return;
    }
    const matches = cryptoList.filter(
      (crypto) =>
        crypto.name.toLowerCase().includes(query) || crypto.symbol.toLowerCase().includes(query)
    );
    setFilteredCryptoList(matches);
    setSelectedCrypto(matches.length > 0 ? matches[0].id : "");
  }, [searchQuery, cryptoList]);

  const runAnalysis = useCallback(async () => {
    const coin = cryptoList.find((item) => item.id === selectedCrypto);
    if (!coin) {
      setError("Please select a cryptocurrency.");
      return;
    }

    Keyboard.dismiss();
    const runId = ++runIdRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    const startedAt = Date.now();

    setError(null);
    setAnalysis(null);
    setStep(0);
    setAnalyzing(true);

    try {
      // Step 1: real 30-day price history. If this fails we carry on with market data only.
      let prices: number[] | null = null;
      try {
        const chart = await axios.get(`https://api.coingecko.com/api/v3/coins/${coin.id}/market_chart`, {
          params: { vs_currency: "usd", days: 30, interval: "daily" },
          timeout: 15000,
          signal: controller.signal,
        });
        const series: number[] = Array.isArray(chart.data?.prices)
          ? chart.data.prices.map((point: number[]) => point[1]).filter((p: number) => Number.isFinite(p))
          : [];
        prices = series.length >= 7 ? series : null;
      } catch (e) {
        if (axios.isCancel(e)) return;
        console.warn("30-day history unavailable:", e);
      }
      if (runId !== runIdRef.current) return;

      const result = buildAnalysis(coin, prices);

      // Reveal the remaining steps; the whole wait lasts at least MIN_LOADING_MS
      const remaining = Math.max(MIN_LOADING_MS - (Date.now() - startedAt), 900);
      for (let i = 1; i <= STEPS.length; i++) {
        setStep(i);
        await delay(i === STEPS.length ? 350 : remaining / (STEPS.length - 1));
        if (runId !== runIdRef.current) return;
      }

      setAnalysis(result);
    } catch (e) {
      if (runId !== runIdRef.current) return;
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      if (runId === runIdRef.current) setAnalyzing(false);
    }
  }, [cryptoList, selectedCrypto]);

  const cancelAnalysis = () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    setAnalyzing(false);
    setStep(0);
  };

  const resetAnalysis = () => {
    setAnalysis(null);
    setError(null);
  };

  // ---------- Select ----------
  const renderSelect = () => (
    <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Select cryptocurrency</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.subtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search cryptocurrency..."
            placeholderTextColor={COLORS.subtle}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setError(null);
            }}
            autoCorrect={false}
            accessibilityLabel="Search cryptocurrency"
          />
          {searchQuery ? (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={20} color={COLORS.subtle} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.pickerBox}>
          {fetchingCoins ? (
            <ActivityIndicator size="small" color={COLORS.violet} />
          ) : filteredCryptoList.length === 0 ? (
            <Text style={styles.noMatch}>No coins match your search.</Text>
          ) : (
            <Picker
              selectedValue={selectedCrypto}
              onValueChange={(value) => {
                setSelectedCrypto(value);
                setError(null);
              }}
              style={styles.picker}
              dropdownIconColor={COLORS.muted}
              mode="dropdown"
            >
              {filteredCryptoList.map((crypto) => (
                <Picker.Item
                  key={crypto.id}
                  label={`${crypto.name} (${crypto.symbol.toUpperCase()})`}
                  value={crypto.id}
                  color={COLORS.text}
                />
              ))}
            </Picker>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, (fetchingCoins || !selectedCrypto) && styles.buttonDisabled]}
        onPress={runAnalysis}
        disabled={fetchingCoins || !selectedCrypto}
        accessibilityRole="button"
        activeOpacity={0.85}
      >
        <Ionicons name="sparkles" size={20} color={COLORS.ink} />
        <Text style={styles.primaryText}>Analyze</Text>
      </TouchableOpacity>

      {error && (
        <View style={styles.errorCard}>
          <LottieView
            source={require("../assets/lottie/error.json")}
            autoPlay
            loop
            style={styles.errorAnimation}
          />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>What you get</Text>
      <View style={styles.teasers}>
        {(
          [
            { icon: "trending-up-outline", label: "7-day estimate", tint: COLORS.cyanTint, color: COLORS.teal },
            { icon: "shield-checkmark-outline", label: "Risk level", tint: COLORS.amberTint, color: COLORS.amber },
            { icon: "swap-horizontal-outline", label: "Buy / Hold / Sell signal", tint: COLORS.violetTint, color: COLORS.violet },
          ] as { icon: IconName; label: string; tint: string; color: string }[]
        ).map((item, index) => (
          <View key={item.label} style={[styles.teaser, index > 0 && styles.teaserGap]}>
            <View style={[styles.teaserIcon, { backgroundColor: item.tint }]}>
              <Ionicons name={item.icon} size={22} color={item.color} />
            </View>
            <Text style={styles.teaserLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.footnote}>Estimates use recent price changes. Not financial advice.</Text>
    </>
  );

  // ---------- Analyzing ----------
  const renderAnalyzing = () => {
    const coinName = cryptoList.find((item) => item.id === selectedCrypto)?.name ?? "";
    return (
      <>
        <View style={[styles.card, styles.loadingCard]}>
          <LottieView
            source={require("../assets/lottie/spl.json")}
            autoPlay
            loop
            style={styles.loadingAnimation}
          />
          <Text style={styles.loadingTitle}>Analyzing {coinName}</Text>
          <Text style={styles.loadingSubtitle}>Working through recent price data</Text>
        </View>

        <View style={styles.stepsCard}>
          {STEPS.map((label, index) => {
            const done = index < step;
            const current = index === step;
            return (
              <View
                key={label}
                style={[styles.stepRow, index === STEPS.length - 1 && styles.stepRowLast]}
              >
                {done ? (
                  <View style={[styles.stepDot, styles.stepDone]}>
                    <Ionicons name="checkmark" size={14} color={COLORS.buy} />
                  </View>
                ) : current ? (
                  <ActivityIndicator size="small" color={COLORS.violet} style={styles.stepSpinner} />
                ) : (
                  <View style={[styles.stepDot, styles.stepPending]} />
                )}
                <Text style={[styles.stepText, current && styles.stepTextCurrent, !done && !current && styles.stepTextPending]}>
                  {label}
                </Text>
              </View>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={cancelAnalysis}
          accessibilityRole="button"
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryText}>Cancel</Text>
        </TouchableOpacity>
      </>
    );
  };

  // ---------- Result ----------
  const renderResult = (result: Analysis) => {
    const { coin } = result;
    const risk = RISK_STYLES[result.risk];
    const riskIndex = result.risk === "low" ? 0 : result.risk === "medium" ? 1 : 2;
    const stats: { label: string; value: string }[] = [
      { label: "24h high", value: coin.high_24h ? formatUsd(coin.high_24h) : "N/A" },
      { label: "24h low", value: coin.low_24h ? formatUsd(coin.low_24h) : "N/A" },
      { label: "From all-time high", value: formatPercent(coin.ath_change_percentage) },
      {
        label: "Volume / market cap",
        value:
          coin.total_volume && coin.market_cap
            ? `${((coin.total_volume / coin.market_cap) * 100).toFixed(1)}%`
            : "N/A",
      },
    ];

    return (
      <>
        <View style={styles.coinHeader}>
          {coin.image ? (
            <Image source={{ uri: coin.image }} style={styles.coinImage} />
          ) : (
            <View style={[styles.coinImage, styles.coinFallback]}>
              <Text style={styles.coinLetter}>{coin.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.coinNames}>
            <Text style={styles.coinName}>{coin.name}</Text>
            <Text style={styles.coinSymbol}>{coin.symbol.toUpperCase()}</Text>
          </View>
          <TouchableOpacity
            style={styles.smallButton}
            onPress={resetAnalysis}
            accessibilityRole="button"
            activeOpacity={0.85}
          >
            <Text style={styles.smallButtonText}>New analysis</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.estimateCard}>
          <View style={styles.estimateGlow} />
          <Text style={styles.estimateLabel}>Estimated 7-day price</Text>
          <Text style={styles.estimateValue}>
            {formatUsd(result.estimate)}
          </Text>
          <View style={styles.estimatePill}>
            <Text style={styles.estimatePillText}>{formatPercent(result.estimateChange)} vs today</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitleInline}>Market signal</Text>
            <View style={styles.tag}>
              <Text style={styles.tagText}>Rule-based</Text>
            </View>
          </View>
          <View style={styles.signalRow}>
            {(["buy", "hold", "sell"] as Signal[]).map((item, index) => {
              const active = result.signal === item;
              const activeBg = item === "buy" ? COLORS.buy : item === "sell" ? COLORS.sell : COLORS.text;
              return (
                <View
                  key={item}
                  style={[
                    styles.signalButton,
                    index > 0 && styles.signalGap,
                    active && { backgroundColor: activeBg, borderColor: activeBg },
                  ]}
                  accessibilityLabel={`${item}${active ? ", current signal" : ""}`}
                >
                  <Text style={[styles.signalText, active && styles.signalTextActive]}>
                    {item === "buy" ? "Buy" : item === "hold" ? "Hold" : "Sell"}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.reasonText}>{result.signalReason}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitleInline}>Risk level</Text>
            <View style={[styles.tag, { backgroundColor: risk.tint }]}>
              <Text style={[styles.tagText, { color: risk.color }]}>{risk.label}</Text>
            </View>
          </View>
          <View style={styles.gauge}>
            {(["low", "medium", "high"] as RiskLevel[]).map((level, index) => (
              <View
                key={level}
                style={[
                  styles.gaugeSegment,
                  index > 0 && styles.gaugeGap,
                  { backgroundColor: RISK_STYLES[level].color, opacity: index === riskIndex ? 1 : 0.3 },
                ]}
              />
            ))}
          </View>
          <View style={styles.gaugeLabels}>
            <Text style={styles.smallLabel}>Low</Text>
            <Text style={[styles.smallLabel, styles.smallLabelActive]}>{risk.label}</Text>
            <Text style={styles.smallLabel}>High</Text>
          </View>
          <View style={styles.factList}>
            <View style={styles.factRow}>
              <Text style={styles.smallLabel}>Volatility (30 days)</Text>
              <Text style={styles.factValue}>
                {result.volatility !== null ? `${result.volatility.toFixed(1)}% / day` : "N/A"}
              </Text>
            </View>
            <View style={styles.factRow}>
              <Text style={styles.smallLabel}>24h price range</Text>
              <Text style={styles.factValue}>
                {result.rangePct !== null ? `${result.rangePct.toFixed(1)}%` : "N/A"}
              </Text>
            </View>
            <View style={styles.factRow}>
              <Text style={styles.smallLabel}>Market cap rank</Text>
              <Text style={styles.factValue}>{coin.market_cap_rank ? `#${coin.market_cap_rank}` : "N/A"}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={[styles.cardTitleInline, styles.momentumTitle]}>Price momentum</Text>
          {result.momentum.map((item) => {
            const value = item.value;
            const has = typeof value === "number" && Number.isFinite(value);
            const isUp = has && (value as number) >= 0;
            const fill = has ? Math.min(Math.abs(value as number) / MOMENTUM_SCALE, 1) * 50 : 0;
            return (
              <View key={item.label} style={styles.momentumRow}>
                <Text style={[styles.smallLabel, styles.momentumLabel]}>{item.label}</Text>
                <View style={styles.track}>
                  <View style={styles.trackCenter} />
                  {has && (
                    <View
                      style={[
                        styles.trackFill,
                        {
                          width: `${fill}%`,
                          left: isUp ? "50%" : `${50 - fill}%`,
                          backgroundColor: isUp ? COLORS.buy : COLORS.sell,
                        },
                      ]}
                    />
                  )}
                </View>
                <View style={[styles.pill, { backgroundColor: !has ? COLORS.input : isUp ? COLORS.buyTint : COLORS.sellTint }]}>
                  <Text style={[styles.pillText, { color: !has ? COLORS.muted : isUp ? COLORS.buy : COLORS.sell }]}>
                    {formatPercent(value)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.statsGrid}>
          {stats.map((item, index) => (
            <View key={item.label} style={[styles.statTile, index % 2 === 1 && styles.statTileRight]}>
              <Text style={styles.smallLabel}>{item.label}</Text>
              <Text style={styles.statValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.noteCard}>
          <Ionicons name="information-circle-outline" size={20} color={COLORS.muted} style={styles.noteIcon} />
          <Text style={styles.noteText}>
            How this works: the estimate compounds the latest 24-hour change for 7 days. Risk and
            signal come from rules on price history, volatility and momentum. It is not an AI
            forecast or financial advice.
            {result.hasHistory ? "" : " The 30-day history was unavailable, so volatility and the average-based trend were left out."}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={resetAnalysis}
          accessibilityRole="button"
          activeOpacity={0.85}
        >
          <Ionicons name="sparkles" size={20} color={COLORS.ink} />
          <Text style={styles.primaryText}>Analyze another coin</Text>
        </TouchableOpacity>
      </>
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Crypto Price Outlook"
        subtitle="Estimate, risk and signal from recent prices"
        animation={require("../assets/lottie/spl.json")}
      />
      <View style={styles.body}>
        {analyzing ? renderAnalyzing() : analysis ? renderResult(analysis) : renderSelect()}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  body: { paddingHorizontal: PAGE_PADDING },

  // Cards and shared bits
  card: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  cardTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text, marginBottom: 12 },
  cardTitleInline: { fontSize: 18, fontWeight: "600", color: COLORS.text },
  cardHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.violetTint,
  },
  tagText: { fontSize: 12, fontWeight: "700", color: COLORS.violet },
  smallLabel: { fontSize: 12, color: COLORS.muted },
  smallLabelActive: { fontWeight: "600", color: COLORS.text },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text, marginTop: 8, marginBottom: 12 },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    marginBottom: 16,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
  },
  buttonDisabled: { opacity: 0.5 },
  primaryText: { fontSize: 15, fontWeight: "600", color: COLORS.ink, marginLeft: 8 },
  secondaryButton: {
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    marginTop: 4,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  secondaryText: { fontSize: 15, fontWeight: "600", color: COLORS.text },

  // Select
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text, padding: 0 },
  pickerBox: {
    justifyContent: "center",
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.input,
    overflow: "hidden",
  },
  picker: { height: 52, color: COLORS.text },
  noMatch: { fontSize: 14, color: COLORS.muted, textAlign: "center" },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    padding: 12,
    borderRadius: 18,
    backgroundColor: COLORS.sellTint,
    borderWidth: 1,
    borderColor: COLORS.sell,
  },
  errorAnimation: { width: 64, height: 64, marginRight: 8 },
  errorText: { flex: 1, fontSize: 13, color: COLORS.sell },
  teasers: { flexDirection: "row" },
  teaser: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  teaserGap: { marginLeft: 10 },
  teaserIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  teaserLabel: { fontSize: 12, fontWeight: "600", color: COLORS.text, textAlign: "center" },
  footnote: { fontSize: 11, color: COLORS.muted, textAlign: "center", marginTop: 20 },

  // Analyzing
  loadingCard: { alignItems: "center", paddingVertical: 24 },
  loadingAnimation: { width: 160, height: 160 },
  loadingTitle: { fontSize: 20, fontWeight: "700", color: COLORS.text, marginTop: 8 },
  loadingSubtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  stepsCard: {
    paddingHorizontal: 16,
    marginBottom: 16,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stepRowLast: { borderBottomWidth: 0 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDone: { backgroundColor: COLORS.buyTint },
  stepPending: { borderWidth: 2, borderColor: COLORS.borderStrong },
  stepSpinner: { width: 24, height: 24, marginRight: 12 },
  stepText: { fontSize: 14, color: COLORS.text },
  stepTextCurrent: { fontWeight: "600" },
  stepTextPending: { color: COLORS.subtle },

  // Result header
  coinHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  coinImage: { width: 48, height: 48, borderRadius: 24, marginRight: 12, backgroundColor: COLORS.surface },
  coinFallback: { alignItems: "center", justifyContent: "center", backgroundColor: COLORS.amberTint },
  coinLetter: { fontSize: 20, fontWeight: "700", color: COLORS.amber },
  coinNames: { flex: 1 },
  coinName: { fontSize: 22, fontWeight: "700", color: COLORS.text, letterSpacing: -0.2 },
  coinSymbol: { fontSize: 12, color: COLORS.muted },
  smallButton: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  smallButtonText: { fontSize: 14, fontWeight: "600", color: COLORS.text },

  // Estimate
  estimateCard: {
    padding: 20,
    marginBottom: 16,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: COLORS.violet,
  },
  estimateGlow: {
    position: "absolute",
    right: -60,
    bottom: -90,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "rgba(14, 116, 144, 0.75)",
  },
  estimateLabel: { fontSize: 12, fontWeight: "600", color: "#FFFFFF" },
  estimateValue: { fontSize: 34, fontWeight: "700", color: "#FFFFFF", marginTop: 4, marginBottom: 12 },
  estimatePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(11, 14, 26, 0.45)",
  },
  estimatePillText: { fontSize: 12, fontWeight: "600", color: "#FFFFFF" },

  // Signal
  signalRow: { flexDirection: "row", marginTop: 12 },
  signalButton: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  signalGap: { marginLeft: 8 },
  signalText: { fontSize: 14, fontWeight: "600", color: COLORS.muted },
  signalTextActive: { color: "#FFFFFF" },
  reasonText: { fontSize: 13, lineHeight: 19, color: COLORS.muted, marginTop: 12 },

  // Risk
  gauge: { flexDirection: "row", marginTop: 14 },
  gaugeSegment: { flex: 1, height: 8, borderRadius: 4 },
  gaugeGap: { marginLeft: 4 },
  gaugeLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  factList: { marginTop: 12 },
  factRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 32,
  },
  factValue: { fontSize: 14, fontWeight: "700", color: COLORS.text },

  // Momentum
  momentumTitle: { marginBottom: 8 },
  momentumRow: { flexDirection: "row", alignItems: "center", height: 36 },
  momentumLabel: { width: 58 },
  track: {
    flex: 1,
    height: 8,
    marginHorizontal: 12,
    borderRadius: 4,
    backgroundColor: "#EEF2F7",
    justifyContent: "center",
  },
  trackCenter: {
    position: "absolute",
    left: "50%",
    top: -3,
    bottom: -3,
    width: 1,
    backgroundColor: "rgba(15, 23, 42, 0.3)",
  },
  trackFill: { position: "absolute", top: 0, bottom: 0, borderRadius: 4 },
  pill: { minWidth: 64, alignItems: "center", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: "600" },

  // Key figures
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  statTile: {
    width: "48.5%",
    padding: 14,
    marginBottom: 12,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  statTileRight: {},
  statValue: { fontSize: 16, fontWeight: "700", color: COLORS.text, marginTop: 2 },

  // Note
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
    marginVertical: 4,
    marginBottom: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  noteIcon: { marginRight: 12, marginTop: 1 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18, color: COLORS.muted },
});

export default CryptoPricePredictor;