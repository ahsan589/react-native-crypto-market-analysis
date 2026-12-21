import axios from "axios";

// Demo API key for CoinGecko — used automatically when the public endpoint rate-limits (HTTP 429)
const CG_DEMO_KEY = "CG-9ayLPTvWHfyQeHB9XuLXaGHb";

// GET helper that transparently retries with the demo key on 429 rate-limit responses
const cgGet = async (path, params = {}) => {
  try {
    const response = await axios.get(path, { params });
    return response.data;
  } catch (e) {
    if (e.response?.status === 429) {
      const response = await axios.get(path, {
        params: { ...params, x_cg_demo_api_key: CG_DEMO_KEY },
      });
      return response.data;
    }
    throw e;
  }
};

export const getDetailedCoinData = async (coinId) => {
  try {
    return await cgGet(`https://api.coingecko.com/api/v3/coins/${coinId}`, {
      localization: false,
      tickers: true,
      market_data: true,
      community_data: false,
      developer_data: false,
      sparkline: false,
    });
  } catch (e) {
    console.log(e);
  }
}

export const getCoinMarketChart = async (coinId, selectedRange) => {
  try {
    return await cgGet(`https://api.coingecko.com/api/v3/coins/${coinId}/market_chart`, {
      vs_currency: "usd",
      days: selectedRange,
      interval: "hourly",
    });
  } catch (e) {
    console.log(e)
  }
}

export const getMarketData = async (pageCount = 5) => {
  try {
    let allData = [];

    // Loop through multiple pages
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
      const data = await cgGet(
        `https://api.coingecko.com/api/v3/coins/markets`,
        {
          vs_currency: "usd",
          order: "market_cap_desc",
          per_page: 250,
          page: pageNumber,
          sparkline: false,
          price_change_percentage: "24h",
        }
      );

      // Add the data from the current page to the allData array
      allData = [...allData, ...data];
    }

    return allData;
  } catch (e) {
    console.error("Error fetching market data:", e);
    return []; // Return an empty array in case of error
  }
};

export const getWatchlistedCoins = async (pageNumber = 1, coinIds) => {
  try {
    return await cgGet(`https://api.coingecko.com/api/v3/coins/markets`, {
      vs_currency: "usd",
      ids: coinIds,
      order: "market_cap_desc",
      per_page: 50,
      page: pageNumber,
      sparkline: false,
      price_change_percentage: "24h",
    });
  } catch (e) {
    console.log(e);
    return [];
  }
}

export const getAllCoins = async () => {
  try {
    return await cgGet(`https://api.coingecko.com/api/v3/coins/list`, { include_platform: false });
  } catch (e) {
    console.error(e);
    return [];
  }
}

export const getCandleChartData = async (coinId, days = 1) => {
  try {
    return await cgGet(`https://api.coingecko.com/api/v3/coins/${coinId}/ohlc`, {
      vs_currency: "usd",
      days,
    });
  } catch (e) {
    console.log(e);
    return [];
  }
}