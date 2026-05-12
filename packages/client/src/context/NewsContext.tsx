import { createContext, useReducer, type ReactNode, type Dispatch } from 'react';
import type { INewsItem, ICategory, ITopicConfig, IPagination, IApiError } from '@ai-news/shared';

export interface NewsState {
  items: INewsItem[];
  selectedItem: INewsItem | null;
  currentTopicId: string;
  currentCategoryId: string;
  search: string;
  date: string;
  page: number;
  pagination: IPagination | null;
  loading: 'idle' | 'loading' | 'loadingMore' | 'success' | 'error';
  error: IApiError | null;
  topics: ITopicConfig[];
  categories: ICategory[];
  detailOpen: boolean;
}

const initialState: NewsState = {
  items: [],
  selectedItem: null,
  currentTopicId: 'ai-dev',
  currentCategoryId: 'llm',
  search: '',
  date: new Date().toISOString().slice(0, 10),
  page: 1,
  pagination: null,
  loading: 'idle',
  error: null,
  topics: [],
  categories: [],
  detailOpen: false,
};

type NewsAction =
  | { type: 'SET_TOPIC'; topicId: string }
  | { type: 'SET_CATEGORY'; categoryId: string }
  | { type: 'SET_DATE'; date: string }
  | { type: 'SET_SEARCH'; search: string }
  | { type: 'SET_TOPICS'; topics: ITopicConfig[] }
  | { type: 'SET_CATEGORIES'; categories: ICategory[] }
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; items: INewsItem[]; pagination: IPagination }
  | { type: 'FETCH_ERROR'; error: IApiError }
  | { type: 'LOAD_MORE_START' }
  | { type: 'LOAD_MORE_SUCCESS'; items: INewsItem[]; pagination: IPagination }
  | { type: 'LOAD_MORE_ERROR'; error: IApiError }
  | { type: 'SELECT_ITEM'; item: INewsItem }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'RESET_PAGE' };

function newsReducer(state: NewsState, action: NewsAction): NewsState {
  switch (action.type) {
    case 'SET_TOPIC':
      return { ...state, currentTopicId: action.topicId, page: 1, items: [] };
    case 'SET_CATEGORY':
      return { ...state, currentCategoryId: action.categoryId, page: 1, items: [] };
    case 'SET_DATE':
      return { ...state, date: action.date, page: 1, items: [] };
    case 'SET_SEARCH':
      return { ...state, search: action.search, page: 1, items: [] };
    case 'SET_TOPICS':
      return { ...state, topics: action.topics };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.categories };
    case 'FETCH_START':
      return { ...state, loading: 'loading', error: null };
    case 'FETCH_SUCCESS':
      return { ...state, loading: 'success', items: action.items, pagination: action.pagination };
    case 'FETCH_ERROR':
      return { ...state, loading: 'error', error: action.error, items: [] };
    case 'LOAD_MORE_START':
      return { ...state, loading: 'loadingMore' };
    case 'LOAD_MORE_SUCCESS':
      return { ...state, loading: 'success', items: [...state.items, ...action.items], pagination: action.pagination, page: state.page + 1 };
    case 'LOAD_MORE_ERROR':
      return { ...state, loading: 'error', error: action.error };
    case 'SELECT_ITEM':
      return { ...state, selectedItem: action.item, detailOpen: true };
    case 'CLEAR_SELECTION':
      return { ...state, selectedItem: null, detailOpen: false };
    case 'RESET_PAGE':
      return { ...state, page: 1 };
    default:
      return state;
  }
}

export const NewsStateContext = createContext<NewsState>(initialState);
export const NewsDispatchContext = createContext<Dispatch<NewsAction>>(() => {});

export function NewsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(newsReducer, initialState);

  return (
    <NewsStateContext.Provider value={state}>
      <NewsDispatchContext.Provider value={dispatch}>
        {children}
      </NewsDispatchContext.Provider>
    </NewsStateContext.Provider>
  );
}
