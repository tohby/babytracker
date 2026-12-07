import * as WebBrowser from 'expo-web-browser';

import { API_URL } from '@/lib/api';

/** Public pages served by the API (api/lang/{locale}/legal): the same URLs the store listings use. */
export type WebPage = 'privacy' | 'terms' | 'support';

export const webPageUrl = (page: WebPage) => `${API_URL}/${page}`;

/** Opens a public page in the in-app browser. */
export const openWebPage = (page: WebPage) => WebBrowser.openBrowserAsync(webPageUrl(page));
