import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import axios from "axios";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import ErrorView from "@/components/ErrorView";
import LoadingView from "@/components/LoadingView";
import { COLORS, PAGE_PADDING, SHADOW, formatCompact } from "@/constants/ui";

interface ExchangeDetails {
  id: string;
  name: string;
  image: string;
  trust_score_rank: number;
  country: string;
  year_established: number;
  trade_volume_24h_btc: number;
  url: string;
  description: string;
  facebook_url: string;
  twitter_handle: string;
  reddit_url: string;
  telegram_url: string;
  markets: number;
}

const MAX_DESCRIPTION_LINES = 3;

const ExchangeDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { exchangeId } = route.params;
  const [exchange, setExchange] = useState<ExchangeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFullDescription, setShowFullDescription] = useState(false);
  const insets = useSafeAreaInsets();
  const containerStyle = [
    { flex: 1, backgroundColor: COLORS.background, paddingTop: insets.top, paddingBottom: insets.bottom },
    styles.screen,
  ];

  const fetchExchangeDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`https://api.coingecko.com/api/v3/exchanges/${exchangeId}`);
      setExchange(response.data);
      navigation.setOptions({ title: response.data.name });
    } catch (err) {
      setError("Failed to load exchange details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [exchangeId, navigation]);

  useEffect(() => {
    fetchExchangeDetails();
  }, [fetchExchangeDetails]);

  const openLink = (url: string) => {
    Linking.canOpenURL(url).then((supported) => {
      if (supported) Linking.openURL(url);
    });
  };

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={fetchExchangeDetails} />;
  if (!exchange) return <ErrorView message="Exchange details not available" />;

  const descriptionText = exchange.description
    ? exchange.description
        .split("\n")
        .filter((line: string) => line.trim() !== "")
        .join("\n")
    : "";

  const socials = [
    exchange.facebook_url && {
      key: "facebook",
      icon: "logo-facebook" as const,
      color: "#3b5998",
      url: exchange.facebook_url,
    },
    exchange.twitter_handle && {
      key: "twitter",
      icon: "logo-twitter" as const,
      color: "#1d9bf0",
      url: `https://twitter.com/${exchange.twitter_handle}`,
    },
    exchange.reddit_url && {
      key: "reddit",
      icon: "logo-reddit" as const,
      color: "#ff4500",
      url: exchange.reddit_url,
    },
  ].filter(Boolean) as { key: string; icon: any; color: string; url: string }[];

  return (
    <View style={styles.screen}>
      <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        {exchange.image ? (
          <Image
            source={{ uri: exchange.image }}
            style={styles.logo}
            accessibilityLabel={`${exchange.name} logo`}
          />
        ) : (
          <View style={[styles.logo, styles.logoFallback]}>
            <Text style={styles.logoLetter}>{exchange.name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.title}>{exchange.name}</Text>
          <View style={styles.countryRow}>
            <Ionicons name="location-outline" size={14} color={COLORS.muted} />
            <Text style={styles.country}>{exchange.country || "Global"}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>#{exchange.trust_score_rank || "N/A"}</Text>
            <Text style={styles.statLabel}>Trust Rank</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{exchange.year_established || "N/A"}</Text>
            <Text style={styles.statLabel}>Established</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{exchange.markets?.toLocaleString() || "N/A"}</Text>
            <Text style={styles.statLabel}>Markets</Text>
          </View>
        </View>
        <View style={styles.volumeRow}>
          <Text style={styles.statLabel}>24h Volume</Text>
          <Text style={styles.volumeValue}>
            {exchange.trade_volume_24h_btc ? `${formatCompact(exchange.trade_volume_24h_btc)} BTC` : "N/A"}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.websiteButton}
        onPress={() => openLink(exchange.url)}
        accessibilityRole="button"
        activeOpacity={0.85}
      >
        <Ionicons name="globe-outline" size={20} color={COLORS.ink} />
        <Text style={styles.websiteText}>Visit Website</Text>
      </TouchableOpacity>

      {descriptionText ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text
            style={styles.description}
            numberOfLines={showFullDescription ? undefined : MAX_DESCRIPTION_LINES}
          >
            {descriptionText}
          </Text>
          <TouchableOpacity
            onPress={() => setShowFullDescription((prev) => !prev)}
            style={styles.moreButton}
            accessibilityRole="button"
          >
            <Text style={styles.moreText}>{showFullDescription ? "Show less" : "Show more"}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {socials.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Social Links</Text>
          <View style={styles.socials}>
            {socials.map((social) => (
              <TouchableOpacity
                key={social.key}
                style={styles.socialButton}
                onPress={() => openLink(social.url)}
                accessibilityRole="button"
                accessibilityLabel={social.key}
              >
                <Ionicons name={social.icon} size={24} color={social.color} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: PAGE_PADDING, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  logo: { width: 72, height: 72, borderRadius: 20, marginRight: 16, backgroundColor: COLORS.surface },
  logoFallback: { alignItems: "center", justifyContent: "center", backgroundColor: COLORS.violetTint },
  logoLetter: { fontSize: 28, fontWeight: "700", color: COLORS.violet },
  headerText: { flex: 1 },
  title: { fontSize: 24, fontWeight: "700", color: COLORS.text, letterSpacing: -0.2 },
  countryRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  country: { fontSize: 14, color: COLORS.muted, marginLeft: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 16,
    ...SHADOW,
  },
  statsRow: { flexDirection: "row" },
  stat: { flex: 1 },
  statValue: { fontSize: 20, fontWeight: "700", color: COLORS.text },
  statLabel: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  volumeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  volumeValue: { fontSize: 15, fontWeight: "700", color: COLORS.text },
  websiteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    marginBottom: 16,
  },
  websiteText: { fontSize: 15, fontWeight: "600", color: COLORS.ink, marginLeft: 8 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
  description: { fontSize: 14, lineHeight: 21, color: COLORS.muted },
  moreButton: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  moreText: { fontSize: 14, fontWeight: "600", color: COLORS.violet },
  socials: { flexDirection: "row", marginTop: 4 },
  socialButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

export default ExchangeDetailScreen;
