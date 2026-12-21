import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Animated,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types";
import HomeStyleHeader from "@/components/HomeStyleHeader";
import LoadingView from "@/components/LoadingView";
import ErrorView from "@/components/ErrorView";
import { COLORS, PAGE_PADDING, SHADOW } from "@/constants/ui";

type VideoScreenNavigationProp = StackNavigationProp<RootStackParamList, "VideoScreen">;

interface VideoItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  progress: number;
  duration: string;
  views: string;
  date: string;
  description: string;
}

interface VideoScreenProps {
  navigation: VideoScreenNavigationProp;
}

const injectedJavaScript = `
  (function() {
    var video = document.querySelector('video');
    if (video) {
      video.addEventListener('timeupdate', function() {
        var progress = (video.currentTime / video.duration) * 100;
        window.ReactNativeWebView.postMessage(JSON.stringify({ progress: progress }));
      });
    }
  })();
  true;
`;

const VideoScreen: React.FC<VideoScreenProps> = ({ navigation }) => {
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("https://raw.githubusercontent.com/ahsan589/crypto_video/main/videos.json");
      if (!response.ok) {
        throw new Error("Failed to fetch videos");
      }
      const data = await response.json();
      setVideos(data);
      setSelectedVideo(data[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [fadeAnim]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // Whole-number progress only, so the list isn't re-rendered several times a second
  const updateProgress = (id: string, progress: number) => {
    if (!Number.isFinite(progress)) return;
    const next = Math.min(100, Math.max(0, Math.floor(progress)));
    setVideos((prevVideos) =>
      prevVideos.some((video) => video.id === id && video.progress !== next)
        ? prevVideos.map((video) => (video.id === id ? { ...video, progress: next } : video))
        : prevVideos
    );
  };

  const renderVideoItem = ({ item }: { item: VideoItem }) => {
    const selected = item.id === selectedVideo?.id;
    return (
      <TouchableOpacity
        style={[styles.videoItem, selected && styles.videoItemSelected]}
        onPress={() => setSelectedVideo(item)}
        accessibilityRole="button"
        accessibilityLabel={`Play ${item.title}`}
        activeOpacity={0.9}
      >
        <View style={styles.thumbnailWrap}>
          <Image source={{ uri: item.thumbnailUrl }} style={styles.thumbnail} />
          <Text style={styles.durationBadge}>{item.duration}</Text>
          {item.progress > 0 && (
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
            </View>
          )}
        </View>

        <View style={styles.videoDetails}>
          <Text style={styles.videoTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {item.date}
          </Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {item.description}
          </Text>
        </View>

        {selected && <Ionicons name="play-circle" size={24} color={COLORS.violet} />}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.safeArea}>
        <HomeStyleHeader title="Crypto Academy" subtitle="Master blockchain technology" />
        <LoadingView />
      </SafeAreaView>
    );
  }
  if (error) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.safeArea}>
        <HomeStyleHeader title="Crypto Academy" subtitle="Master blockchain technology" />
        <ErrorView message={`Oops! ${error}`} onRetry={fetchVideos} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.safeArea}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <HomeStyleHeader
          title="Crypto Academy"
          subtitle="Master blockchain technology"
        />

        {selectedVideo && (
          <View style={styles.player}>
            <WebView
              javaScriptEnabled
              domStorageEnabled
              source={{ uri: selectedVideo.videoUrl }}
              style={styles.webView}
              allowsFullscreenVideo
              startInLoadingState
              injectedJavaScript={injectedJavaScript}
              onMessage={(event) => {
                try {
                  const { progress } = JSON.parse(event.nativeEvent.data);
                  updateProgress(selectedVideo.id, progress);
                } catch (e) {
                  // ignore messages that aren't progress updates
                }
              }}
              renderLoading={() => (
                <View style={styles.playerLoading}>
                  <ActivityIndicator size="large" color={COLORS.violet} />
                </View>
              )}
            />
          </View>
        )}

        <Text style={styles.listTitle}>Recommended Videos</Text>

        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderVideoItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
        />
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  player: {
    height: 195,
    marginHorizontal: PAGE_PADDING,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: COLORS.text,
  },
  webView: { flex: 1 },
  playerLoading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.input,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
    marginHorizontal: PAGE_PADDING,
    marginTop: 20,
    marginBottom: 12,
  },
  listContent: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24 },
  separator: { height: 12 },
  videoItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  videoItemSelected: { borderColor: COLORS.violet, borderWidth: 1.5 },
  thumbnailWrap: { marginRight: 12, borderRadius: 14, overflow: "hidden" },
  thumbnail: { width: 104, height: 64, backgroundColor: COLORS.input },
  durationBadge: {
    position: "absolute",
    bottom: 6,
    right: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
    fontSize: 10,
    fontWeight: "600",
    color: "#FFFFFF",
    backgroundColor: "rgba(11, 14, 26, 0.7)",
  },
  progressTrack: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  progressFill: { height: 3, backgroundColor: COLORS.accent },
  videoDetails: { flex: 1, marginRight: 8 },
  videoTitle: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  metaText: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
});

export default VideoScreen;
