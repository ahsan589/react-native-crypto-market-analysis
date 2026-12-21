export const COLORS = {
    primary: "#03A9F4", // Neon green for crypto vibe
    white: "#FFFFFF",
    black: "#000000",
    gray: "#9E9E9E",
    lightGray: "#E0E0E0",
    darkGray: "#666666",
    darkBackground: "#1A1A1A",
    darkCard: "#2A2A2A",
    darkBorder: "#444444",
    darkIconBackground: "#333333",
    lightPrimary: "#E0FFF1", // Light neon green for backgrounds
  };
  
  export const ICONS: Record<string, string> = {
    Home: "home",
    Crypto: "logo-bitcoin",
    Market: "trending-up",
    Watchlist: "star",
    News: "newspaper",
  };

  export const TAB_ICONS: Record<string, { active: string; inactive: string }> = {
    Home: { active: "home", inactive: "home-outline" },
    Crypto: { active: "logo-bitcoin", inactive: "logo-bitcoin" },
    Market: { active: "trending-up", inactive: "trending-up-outline" },
    Watchlist: { active: "star", inactive: "star-outline" },
    News: { active: "newspaper", inactive: "newspaper-outline" },
  };