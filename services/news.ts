import axios from 'axios';
import { NewsItem } from '../types';

interface NewsApiItem {
  title?: string;
  description?: string;
  content?: string;
  pubDate?: string;
  link?: string;
  guid?: string;
  thumbnail?: string;
  enclosure?: {
    link?: string;
    thumbnail?: string;
  };
  categories?: string[];
}

interface NewsApiResponse {
  status: string;
  feed?: {
    title?: string;
    image?: string;
  };
  items?: NewsApiItem[];
}

const NEWS_FEED_URL = 'https://www.coindesk.com/arc/outboundfeeds/rss/';

const plainText = (value: string) => value
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/\s+/g, ' ')
  .trim();

export const fetchCryptoNews = async (): Promise<NewsItem[]> => {
  const response = await axios.get<NewsApiResponse>('https://api.rss2json.com/v1/api.json', {
    params: { rss_url: NEWS_FEED_URL },
    timeout: 15000,
  });
  const { data } = response;
  if (data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error('The news service returned an invalid response.');
  }

  const sourceName = data.feed?.title || 'CoinDesk';
  return data.items.map((item, index): NewsItem => {
    const publishedDate = item.pubDate?.replace(' ', 'T');
    const publishedOn = publishedDate
      ? Date.parse(/[zZ]|[+-]\d{2}:?\d{2}$/.test(publishedDate) ? publishedDate : `${publishedDate}Z`) / 1000
      : 0;
    const categories = item.categories?.join('|') || '';
    const image = item.thumbnail || item.enclosure?.thumbnail || item.enclosure?.link || data.feed?.image || '';

    return {
      id: String(item.guid || item.link || `${publishedOn}-${index}`),
      guid: String(item.guid || item.link || `${publishedOn}-${index}`),
      published_on: Number.isFinite(publishedOn) ? publishedOn : 0,
      imageurl: image,
      title: plainText(item.title || 'Untitled news'),
      url: item.link || '',
      body: plainText(item.description || item.content || ''),
      tags: categories,
      lang: 'EN',
      upvotes: 0,
      downvotes: 0,
      categories,
      source_info: {
        name: sourceName,
        img: data.feed?.image || '',
        lang: 'EN',
      },
      source: sourceName,
    };
  });
};
