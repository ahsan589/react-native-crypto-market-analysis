import { StackNavigationProp } from "@react-navigation/stack";
import { NewsItem } from "./index"; // adjust to wherever NewsItem is defined

export type RootStackParamList = {
  CoinDetailedScreen: { coinId: string };
  WatchlistScreen: undefined;
  NewsDetail: { item: NewsItem };
  News: undefined;
};

export type WatchlistScreenNavigationProp = StackNavigationProp<RootStackParamList, "WatchlistScreen">;