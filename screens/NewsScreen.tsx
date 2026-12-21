import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import HomeStyleHeader from "@/components/HomeStyleHeader";
import LoadingView from "@/components/LoadingView";
import ErrorView from "@/components/ErrorView";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NewsItem, RootStackParamList } from "../types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchCryptoNews } from "../services/news";

type NewsScreenNavigationProp = StackNavigationProp<RootStackParamList, "NewsScreen">;

type Sentiment = 'positive' | 'negative' | 'neutral';
type VotesState = { [key: string]: 'up' | 'down' };

const POSITIVE_KEYWORDS = [
  'bullish', 'surge', 'growth', 'adopt', 'positive', 'rise', 'approve', 'gain',
  'success', 'breakout', 'innovation', 'partnership', 'launch', 'milestone',
  'approval', 'win', 'solution', 'advantage', 'profit', 'moon', 'rally',
  'breakthrough', 'all-time high', 'ATH', 'soar', 'boom', 'recovery'
];

const NEGATIVE_KEYWORDS = [
  'bearish', 'drop', 'crash', 'scam', 'hack', 'ban', 'negative', 'loss', 'fail',
  'warning', 'alert', 'risk', 'volatility', 'fraud', 'sell-off', 'plunge', 'dip',
  'trouble', 'issue', 'delay', 'lawsuit', 'investigation', 'FUD', 'bankruptcy',
  'collapse', 'correction', 'retreat', 'sink', 'decline', 'dump'
];

const getSentiment = (item: NewsItem): Sentiment => {
  const content = `${item.title} ${item.body}`.toLowerCase();
  
  const positiveScore = POSITIVE_KEYWORDS.filter(word => content.includes(word)).length;
  const negativeScore = NEGATIVE_KEYWORDS.filter(word => content.includes(word)).length;

  const totalVotes = item.upvotes + item.downvotes;
  const voteRatio = totalVotes > 0 
    ? (item.upvotes - item.downvotes) / totalVotes
    : 0;

  const combinedScore = 
    (positiveScore - negativeScore) * 0.7 + 
    voteRatio * 0.3;

  if (combinedScore > 0.3) return 'positive';
  if (combinedScore < -0.3) return 'negative';
  return 'neutral';
};

const NewsScreen = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [votes, setVotes] = useState<VotesState>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const containerStyle = [
    styles.container,
    // The dashboard drawer already renders its own header above this tab.
    // Only reserve the bottom system inset here to avoid repeating the top inset.
    { paddingBottom: insets.bottom },
  ];
  const navigation = useNavigation<NewsScreenNavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchNews = async () => {
    setLoading(true);
    setError(null);
    try {
      setNews(await fetchCryptoNews());
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      try {
        const savedVotes = await AsyncStorage.getItem('@crypto_news_votes');
        if (savedVotes) {
          const parsedVotes: unknown = JSON.parse(savedVotes);
          if (parsedVotes && typeof parsedVotes === "object" && !Array.isArray(parsedVotes)) {
            setVotes(parsedVotes as VotesState);
          }
        }
        
      } catch (err) {
        console.error('Failed to load saved news votes:', err);
      }
      void fetchNews();
    };

    initializeData();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handleVote = async (id: string, type: 'up' | 'down') => {
    if (votes[id]) return; // Prevent multiple votes
    
    const newVotes = { ...votes, [id]: type };
    
    try {
      await AsyncStorage.setItem('@crypto_news_votes', JSON.stringify(newVotes));
      setVotes(newVotes);
    } catch (e) {
      console.error('Failed to save vote:', e);
    }
  };

  const renderItem = ({ item }: { item: NewsItem }) => {
    const userVote = votes[item.id];
    const hasVoted = !!userVote;
    const displayedUpvotes = item.upvotes + (userVote === 'up' ? 1 : 0);
    const displayedDownvotes = item.downvotes + (userVote === 'down' ? 1 : 0);
    const totalVotes = displayedUpvotes + displayedDownvotes;
    
    const sentiment = getSentiment({
      ...item,
      upvotes: displayedUpvotes,
      downvotes: displayedDownvotes,
    });

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("NewsDetail", { item })}
      >
        <Image
          source={{ uri: item.imageurl }}
          style={styles.circularImage}
          defaultSource={require("../assets/images/favicon.png")}
        />

        <View style={styles.textContainer}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.body} numberOfLines={3}>{item.body}</Text>
          <Text style={styles.source}>{item.source_info.name}</Text>
          
          <View style={styles.metricsContainer}>
            <TouchableOpacity
              style={[styles.voteButton, hasVoted && styles.disabledVote]}
              onPress={() => handleVote(item.id, 'up')}
              disabled={hasVoted}
            >
              <Ionicons
                name={userVote === "up" ? "thumbs-up" : "thumbs-up-outline"}
                size={16}
                color={userVote === "up" ? "#4CAF50" : "#999"}
              />
              <Text style={[
                styles.voteCount,
                { color: userVote === 'up' ? "#4CAF50" : "#999" }
              ]}>
                {displayedUpvotes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.voteButton, hasVoted && styles.disabledVote]}
              onPress={() => handleVote(item.id, 'down')}
              disabled={hasVoted}
            >
              <Ionicons
                name={userVote === "down" ? "thumbs-down" : "thumbs-down-outline"}
                size={16}
                color={userVote === "down" ? "#F44336" : "#999"}
              />
              <Text style={[
                styles.voteCount,
                { color: userVote === 'down' ? "#F44336" : "#999" }
              ]}>
                {displayedDownvotes}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.sentimentContainer}>
          <View style={[
            styles.sentimentDot,
            sentiment === 'positive' && styles.positiveDot,
            sentiment === 'negative' && styles.negativeDot,
            sentiment === 'neutral' && styles.neutralDot,
          ]} />
          <Text style={styles.sentimentText}>
            {sentiment.toUpperCase()} | Votes: {totalVotes}
          </Text>
        </View>
        <View style={styles.voteBarContainer}>
          <View style={[
            styles.voteBar,
            { width: `${(displayedUpvotes / (totalVotes || 1)) * 100}%` }
          ]} />
          <View style={[
            styles.voteBar,
            { 
              width: `${(displayedDownvotes / (totalVotes || 1)) * 100}%`,
              backgroundColor: '#F44336'
            }
          ]} />
        </View>
      </TouchableOpacity>
    );
  };
  if (loading) {
    return (
      <View style={containerStyle}>
        <HomeStyleHeader title="Crypto News" subtitle="Community-powered sentiment analysis" />
        <LoadingView />
      </View>
    );
  }
  if (error) {
    return (
      <View style={containerStyle}>
        <HomeStyleHeader title="Crypto News" subtitle="Community-powered sentiment analysis" />
        <ErrorView message={error} onRetry={() => void fetchNews()} />
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <HomeStyleHeader
        title="Crypto News"
        subtitle="Community-powered sentiment analysis"
      />

      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <FlatList
          data={news}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.noResults}>No news available</Text>
            </View>
          }
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={11}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  card: {
    flexDirection: "row",
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    ...SHADOW,
    position: 'relative',
  },
  circularImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 12,
    backgroundColor: "#e0e0e0",
  },
  textContainer: {
    flex: 1,
    justifyContent: "space-between",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 12,
  },
  source: {
    fontSize: 12,
    color: "#888",
    marginBottom: 8,
  },
  metricsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  voteContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  upvotes: {
    fontSize: 12,
    color: "#4CAF50",
    fontWeight: "500",
  },
  downvotes: {
    fontSize: 12,
    color: "#F44336",
    fontWeight: "500",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  error: {
    color: "#F44336",
    fontSize: 16,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: "#03A9F4",
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  noResults: {
    color: "#666",
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: 20,
  },
  sentimentContainer: {
    position: 'absolute',
    bottom: 20,  // Changed from top
    right: 8,   // Keep right alignment
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 6,
    borderRadius: 8,
    gap: 4,
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
  },
  disabledVote: {
    opacity: 0.6,
  },
  voteCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  voteBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    flexDirection: 'row',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: 'hidden',
  },
  voteBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  sentimentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  positiveDot: {
    backgroundColor: '#4CAF50',
  },
  negativeDot: {
    backgroundColor: '#F44336',
  },
  neutralDot: {
    backgroundColor: '#FFC107',
  },
  sentimentText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});

export default NewsScreen;
