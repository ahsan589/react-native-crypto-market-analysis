import React, { useState } from "react";
import {
  Alert,
  LayoutAnimation,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "@/components/ScreenHeader";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type IconName = keyof typeof Ionicons.glyphMap;

const sections: {
  id: string;
  title: string;
  icon: IconName;
  tint: string;
  color: string;
  data: { question: string; answer: string }[];
}[] = [
  {
    id: "app_related",
    title: "App-Related Questions",
    icon: "phone-portrait-outline",
    tint: COLORS.cyanTint,
    color: COLORS.teal,
    data: [
      { question: "How to add a coin to my watchlist?", answer: 'Simply navigate to the coin details page and tap the "Add to Watchlist" button.' },
      { question: "How do I set up alerts?", answer: "Go to the settings menu, select ‘Price Alerts’, and choose the coin and price threshold for the alert." },
      { question: "Is my data secure?", answer: "Yes, we use industry-standard encryption and authentication methods to secure your data." },
    ],
  },
  {
    id: "knowledge_base",
    title: "Crypto Knowledge Base",
    icon: "book-outline",
    tint: COLORS.violetTint,
    color: COLORS.violet,
    data: [
      { question: "What is cryptocurrency?", answer: "Cryptocurrency is a digital currency that uses cryptography for security and operates on decentralized networks." },
      { question: "How does blockchain work?", answer: "Blockchain is a distributed ledger that records transactions across multiple computers securely and transparently." },
      { question: "How do I buy cryptocurrency?", answer: "You can buy cryptocurrency on exchanges like Binance, Coinbase, and Kraken using fiat currency or other cryptocurrencies." },
      { question: "What is market analysis?", answer: "Market analysis involves studying past and current trends to predict future price movements." },
      { question: "Which trends should I follow?", answer: "Traders often follow trends like Moving Averages, RSI, and MACD for signals on market movements." },
      { question: "What is spot trading?", answer: "Spot trading involves buying or selling assets for immediate delivery at current market prices." },
      { question: "What is futures trading?", answer: "Futures trading is a contract-based trading method where you agree to buy or sell an asset at a predetermined future date and price." },
      { question: "How do candlestick charts work?", answer: "Candlestick charts display price movements over time, showing open, close, high, and low prices for each period." },
      { question: "What is a bullish trend?", answer: "A bullish trend indicates rising prices and increasing investor confidence in an asset." },
      { question: "What is a bearish trend?", answer: "A bearish trend signifies falling prices and declining investor confidence." },
      { question: "How to identify support and resistance levels?", answer: "Support is the price level where buying pressure prevents further decline, while resistance is where selling pressure prevents further rise." },
      { question: "What is RSI (Relative Strength Index)?", answer: "RSI is a momentum indicator that measures overbought and oversold conditions in the market." },
      { question: "What is MACD (Moving Average Convergence Divergence)?", answer: "MACD helps identify changes in the strength, direction, momentum, and duration of a trend." },
      { question: "What is Bollinger Bands?", answer: "Bollinger Bands measure volatility and indicate overbought/oversold conditions." },
      { question: "How do I interpret volume in crypto trading?", answer: "Higher trading volume often confirms the strength of a trend, while lower volume can indicate weakness or trend reversals." },
      { question: "What is a stop-loss order?", answer: "A stop-loss order automatically sells an asset when it reaches a predetermined price to minimize losses." },
      { question: "What is leverage trading?", answer: "Leverage allows traders to borrow funds to increase their position size, amplifying both potential gains and losses." },
      { question: "How to avoid liquidation in futures trading?", answer: "Avoid over-leveraging, use stop-loss orders, and maintain sufficient margin balance." },
      { question: "What are common crypto trading strategies?", answer: "Common strategies include day trading, swing trading, scalping, and HODLing." },
    ],
  },
  {
    id: "general_inquiries",
    title: "General Inquiries",
    icon: "bulb-outline",
    tint: COLORS.amberTint,
    color: COLORS.amber,
    data: [
      { question: "Can you add a dark mode feature?", answer: "Thank you for the suggestion! We are considering adding a dark mode in future updates." },
      { question: "Can I request a new coin to be listed?", answer: "Yes, you can submit a request via our feedback form in the settings menu." },
      { question: "Will there be more trading tools in the future?", answer: "We are working on adding more advanced trading tools soon." },
    ],
  },
];

const HelpAndSupportScreen = ({ navigation }: any) => {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggleSection = (sectionId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedSection(expandedSection === sectionId ? null : sectionId);
  };

  const handleContactSupport = () => {
    Alert.alert("Contact Support", "How would you like to contact support?", [
      {
        text: "Email",
        onPress: () => Linking.openURL("mailto:cryptoinsight4198@gmail.com?subject=Support Request"),
      },
      {
        text: "Phone",
        onPress: () => Linking.openURL("tel:+923101788571"),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Help & Support"
        subtitle="Find answers or get in touch"
        animation={require("../assets/lottie/hel.json")}
        style={styles.header}
      />

      {sections.map((section) => {
        const expanded = expandedSection === section.id;
        return (
          <View key={section.id} style={styles.sectionCard}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection(section.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              activeOpacity={0.8}
            >
              <View style={[styles.iconTile, { backgroundColor: section.tint }]}>
                <Ionicons name={section.icon} size={22} color={section.color} />
              </View>
              <View style={styles.sectionText}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.sectionCount}>{section.data.length} questions</Text>
              </View>
              <Ionicons
                name={expanded ? "chevron-up" : "chevron-down"}
                size={20}
                color={COLORS.subtle}
              />
            </TouchableOpacity>

            {expanded &&
              section.data.map((item, index) => (
                <View key={index} style={styles.faq}>
                  <Text style={styles.question}>{item.question}</Text>
                  <Text style={styles.answer}>{item.answer}</Text>
                </View>
              ))}
          </View>
        );
      })}

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={handleContactSupport}
        accessibilityRole="button"
        activeOpacity={0.85}
      >
        <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.ink} />
        <Text style={styles.primaryText}>Contact Support</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        activeOpacity={0.85}
      >
        <Text style={styles.secondaryText}>Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  header: { marginBottom: 20 },
  sectionCard: {
    marginHorizontal: PAGE_PADDING,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...SHADOW,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", padding: 16 },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  sectionText: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  sectionCount: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  faq: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  question: { fontSize: 15, fontWeight: "600", color: COLORS.text, marginBottom: 4 },
  answer: { fontSize: 14, lineHeight: 20, color: COLORS.muted },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    marginHorizontal: PAGE_PADDING,
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
  },
  primaryText: { fontSize: 15, fontWeight: "600", color: COLORS.ink, marginLeft: 8 },
  secondaryButton: {
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    marginHorizontal: PAGE_PADDING,
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  secondaryText: { fontSize: 15, fontWeight: "600", color: COLORS.text },
});

export default HelpAndSupportScreen;
