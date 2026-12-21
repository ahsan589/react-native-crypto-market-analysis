import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Subscription } from "expo-notifications";
import ScreenHeader from "@/components/ScreenHeader";
import LoadingView from "@/components/LoadingView";
import { COLORS, PAGE_PADDING, SHADOW, formatUsd } from "@/constants/ui";

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface Coin {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
}

interface PriceAlert {
  id: string;
  coinName: string;
  coinSymbol: string;
  coinId: string;
  targetPrice: number;
  alertType: string;
  createdAt: number;
}

const ALERTS_STORAGE_KEY = "PRICE_ALERTS";
const PRICE_CHECK_INTERVAL = 30000; // 30 seconds

const PriceAlertScreen = () => {
  const [selectedCoin, setSelectedCoin] = useState<string>("");
  const [cryptoList, setCryptoList] = useState<Coin[]>([]);
  const [filteredCryptoList, setFilteredCryptoList] = useState<Coin[]>([]);
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [alertType, setAlertType] = useState<string>("Above");
  const [loading, setLoading] = useState<boolean>(true);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [fetchingCoins, setFetchingCoins] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const notificationListener = useRef<Subscription | undefined>(undefined);
  const responseListener = useRef<Subscription | undefined>(undefined);

  const saveAlerts = async (newAlerts: PriceAlert[]) => {
    try {
      await AsyncStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(newAlerts));
      setAlerts(newAlerts);
    } catch (e) {
      console.error("Failed to save alerts:", e);
    }
  };

  const loadAlerts = async () => {
    try {
      const savedAlerts = await AsyncStorage.getItem(ALERTS_STORAGE_KEY);
      if (savedAlerts) setAlerts(JSON.parse(savedAlerts));
    } catch (e) {
      console.error("Failed to load alerts:", e);
    }
  };

  // Price monitoring function
  const checkPriceAlerts = useCallback(async () => {
    if (alerts.length === 0) return;

    try {
      const response = await axios.get("https://api.coingecko.com/api/v3/coins/markets", {
        params: {
          vs_currency: "usd",
          ids: alerts.map((alert) => alert.coinId).join(","),
          per_page: alerts.length,
        },
      });

      const currentPrices = response.data;
      const triggeredAlerts: string[] = [];

      for (const alert of alerts) {
        const coin = currentPrices.find((c: Coin) => c.id === alert.coinId);
        if (!coin) continue;

        const shouldTrigger =
          alert.alertType === "Above"
            ? coin.current_price >= alert.targetPrice
            : coin.current_price <= alert.targetPrice;

        if (shouldTrigger) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${alert.coinName} Price Alert!`,
              body: `Price is now $${coin.current_price.toFixed(2)} (Target: ${alert.alertType} $${alert.targetPrice.toFixed(2)})`,
              sound: "default",
            },
            trigger: null,
          });
          triggeredAlerts.push(alert.id);
        }
      }

      if (triggeredAlerts.length > 0) {
        saveAlerts(alerts.filter((alert) => !triggeredAlerts.includes(alert.id)));
      }
    } catch (e) {
      console.error("Error checking price alerts:", e);
    }
  }, [alerts]);

  // Setup price check interval
  useEffect(() => {
    const interval = setInterval(checkPriceAlerts, PRICE_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [checkPriceAlerts]);

  async function registerForPushNotificationsAsync() {
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Failed to get push token for push notification!");
      }
    } catch (e) {
      console.error("Error setting up notifications:", e);
    }
  }

  useEffect(() => {
    registerForPushNotificationsAsync();

    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log("Notification received:", notification);
    });
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("User interacted with notification:", response);
    });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  useEffect(() => {
    const fetchCryptoList = async () => {
      try {
        const response = await axios.get("https://api.coingecko.com/api/v3/coins/markets", {
          params: { vs_currency: "usd", order: "market_cap_desc", per_page: 100, page: 1 },
        });
        setCryptoList(response.data);
        setFilteredCryptoList(response.data);
      } catch (e) {
        console.error("API Error:", e);
        setError("Failed to fetch cryptocurrency list. Please try again later.");
      } finally {
        setLoading(false);
        setFetchingCoins(false);
      }
    };

    fetchCryptoList();
    loadAlerts();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      setFilteredCryptoList(
        cryptoList.filter(
          (crypto) =>
            crypto.name.toLowerCase().includes(query) || crypto.symbol.toLowerCase().includes(query)
        )
      );
    } else {
      setFilteredCryptoList(cryptoList);
    }
  }, [searchQuery, cryptoList]);

  useEffect(() => {
    if (selectedCoin) {
      const coin = cryptoList.find((c) => c.id === selectedCoin);
      if (coin) setCurrentPrice(coin.current_price);
    } else {
      setCurrentPrice(null);
    }
  }, [selectedCoin, cryptoList]);

  const setPriceAlert = () => {
    if (!selectedCoin || !targetPrice) {
      setError("Please select a coin and enter a target price.");
      return;
    }

    const priceValue = parseFloat(targetPrice);
    if (isNaN(priceValue)) {
      setError("Please enter a valid price.");
      return;
    }

    const selected = cryptoList.find((coin) => coin.id === selectedCoin);
    if (!selected) return;

    const newAlert: PriceAlert = {
      id: Date.now().toString(),
      coinName: selected.name,
      coinSymbol: selected.symbol.toUpperCase(),
      coinId: selected.id,
      targetPrice: priceValue,
      alertType,
      createdAt: Date.now(),
    };

    saveAlerts([...alerts, newAlert]);
    setTargetPrice("");
    setError(null);

    Notifications.scheduleNotificationAsync({
      content: {
        title: "Alert Set Successfully",
        body: `Alert set for ${selected.name} (${selected.symbol.toUpperCase()})`,
        sound: "default",
      },
      trigger: null,
    });
  };

  const removeAlert = (id: string) => {
    saveAlerts(alerts.filter((alert) => alert.id !== id));
    Notifications.scheduleNotificationAsync({
      content: {
        title: "Alert Removed",
        body: "Price alert removed successfully",
        sound: "default",
      },
      trigger: null,
    });
  };

  const formatDate = (timestamp: number) =>
    new Date(timestamp).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (loading) return <LoadingView />;

  const canSubmit = !!selectedCoin && !!targetPrice;

  const renderAlertItem = ({ item }: { item: PriceAlert }) => (
    <View style={styles.alertItem}>
      <View style={styles.alertIcon}>
        <Ionicons
          name={item.alertType === "Above" ? "arrow-up" : "arrow-down"}
          size={18}
          color={item.alertType === "Above" ? COLORS.buy : COLORS.sell}
        />
      </View>
      <View style={styles.alertInfo}>
        <Text style={styles.alertCoin} numberOfLines={1}>
          {item.coinName} ({item.coinSymbol})
        </Text>
        <Text style={styles.alertDetails}>
          When price is {item.alertType.toLowerCase()} {formatUsd(item.targetPrice)}
        </Text>
        <Text style={styles.alertTime}>{formatDate(item.createdAt)}</Text>
      </View>
      <TouchableOpacity
        onPress={() => removeAlert(item.id)}
        style={styles.deleteButton}
        accessibilityRole="button"
        accessibilityLabel={`Delete alert for ${item.coinName}`}
      >
        <Ionicons name="trash-outline" size={22} color={COLORS.sell} />
      </TouchableOpacity>
    </View>
  );

  // Kept as an element (not a component) so typing in the inputs doesn't remount it and close the keyboard
  const header = (
    <>
      <ScreenHeader
        title="Price Alerts"
        subtitle="Get notified when prices hit your targets"
        animation={require("../assets/lottie/noti.json")}
      />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create New Alert</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.subtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search cryptocurrency..."
            placeholderTextColor={COLORS.subtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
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
          ) : (
            <Picker
              selectedValue={selectedCoin}
              onValueChange={setSelectedCoin}
              style={styles.picker}
              dropdownIconColor={COLORS.muted}
            >
              <Picker.Item label="Select a cryptocurrency..." value="" />
              {filteredCryptoList.map((crypto) => (
                <Picker.Item
                  key={crypto.id}
                  label={`${crypto.name} (${crypto.symbol.toUpperCase()})`}
                  value={crypto.id}
                />
              ))}
            </Picker>
          )}
        </View>

        {currentPrice !== null && (
          <View style={styles.priceRow}>
            <Text style={styles.label}>Current price</Text>
            <Text style={styles.currentPrice}>{formatUsd(currentPrice)}</Text>
          </View>
        )}

        <Text style={styles.label}>Alert type</Text>
        <View style={styles.segment}>
          {(["Above", "Below"] as const).map((type, index) => {
            const selected = alertType === type;
            return (
              <TouchableOpacity
                key={type}
                style={[styles.segmentButton, index === 0 && styles.segmentGap, selected && styles.segmentActive]}
                onPress={() => setAlertType(type)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Ionicons
                  name={type === "Above" ? "arrow-up" : "arrow-down"}
                  size={16}
                  color={selected ? COLORS.ink : COLORS.muted}
                />
                <Text style={[styles.segmentText, selected && styles.segmentTextActive]}>{type}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, styles.labelSpaced]}>Target price (USD)</Text>
        <TextInput
          style={styles.priceInput}
          placeholder="0.00"
          placeholderTextColor={COLORS.subtle}
          value={targetPrice}
          onChangeText={(text) => setTargetPrice(text.replace(/,/g, ".").replace(/[^0-9.]/g, ""))}
          keyboardType="decimal-pad"
          accessibilityLabel="Target price in USD"
        />

        <TouchableOpacity
          style={[styles.submitButton, !canSubmit && styles.submitDisabled]}
          onPress={setPriceAlert}
          disabled={!canSubmit}
          accessibilityRole="button"
          activeOpacity={0.85}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.ink} />
          <Text style={styles.submitText}>Set Price Alert</Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={22} color={COLORS.sell} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.alertsHeader}>
        <Text style={styles.alertsTitle}>Your Active Alerts</Text>
        <Text style={styles.alertsCount}>
          {alerts.length} alert{alerts.length !== 1 ? "s" : ""}
        </Text>
      </View>
    </>
  );

  const emptyState = (
    <View style={styles.emptyAlerts}>
      <Ionicons name="notifications-off-outline" size={36} color={COLORS.subtle} />
      <Text style={styles.emptyTitle}>No active price alerts</Text>
      <Text style={styles.emptyHint}>Set your first alert above</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        data={alerts}
        renderItem={renderAlertItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingBottom: 30 },
  card: {
    marginHorizontal: PAGE_PADDING,
    marginBottom: 16,
    padding: 16,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  cardTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text, marginBottom: 16 },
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
    minHeight: 50,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.input,
    overflow: "hidden",
  },
  picker: { height: 50, color: COLORS.text },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.muted, marginBottom: 8 },
  labelSpaced: { marginTop: 16 },
  currentPrice: { fontSize: 14, fontWeight: "700", color: COLORS.teal, marginBottom: 8 },
  segment: { flexDirection: "row" },
  segmentButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  segmentGap: { marginRight: 8 },
  segmentActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  segmentText: { fontSize: 14, fontWeight: "600", color: COLORS.muted, marginLeft: 6 },
  segmentTextActive: { color: COLORS.ink },
  priceInput: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.input,
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { fontSize: 15, fontWeight: "600", color: COLORS.ink, marginLeft: 8 },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: PAGE_PADDING,
    marginBottom: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.sellTint,
    borderWidth: 1,
    borderColor: COLORS.sell,
  },
  errorText: { flex: 1, marginLeft: 8, fontSize: 13, color: COLORS.sell },
  alertsHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginHorizontal: PAGE_PADDING,
    marginBottom: 12,
  },
  alertsTitle: { fontSize: 18, fontWeight: "600", color: COLORS.text },
  alertsCount: { fontSize: 12, color: COLORS.muted },
  alertItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: PAGE_PADDING,
    marginBottom: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    backgroundColor: COLORS.input,
  },
  alertInfo: { flex: 1 },
  alertCoin: { fontSize: 15, fontWeight: "600", color: COLORS.text },
  alertDetails: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  alertTime: { fontSize: 11, color: COLORS.subtle, marginTop: 2 },
  deleteButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  emptyAlerts: {
    alignItems: "center",
    marginHorizontal: PAGE_PADDING,
    padding: 24,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(15, 23, 42, 0.2)",
  },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: COLORS.text, marginTop: 8 },
  emptyHint: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
});

export default PriceAlertScreen;
