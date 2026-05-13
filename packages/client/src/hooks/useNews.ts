import { useContext, useCallback } from 'react';
import { NewsStateContext, NewsDispatchContext } from '../context/NewsContext';
import { api } from '../api/client';
import type { IApiResponse, INewsItem, ITopicConfig, ICategory } from '@ai-news/shared';

export function useNews() {
  const state = useContext(NewsStateContext);
  const dispatch = useContext(NewsDispatchContext);

  const fetchTopics = useCallback(async () => {
    try {
      const topics = await api.get<ITopicConfig[]>('/api/news/topics');
      dispatch({ type: 'SET_TOPICS', topics });
      return topics;
    } catch {
      // topics fetch failure is non-critical
    }
  }, [dispatch]);

  const fetchCategories = useCallback(async (topicId: string) => {
    try {
      const categories = await api.get<ICategory[]>(`/api/news/categories?topic=${topicId}`);
      dispatch({ type: 'SET_CATEGORIES', categories });
      return categories;
    } catch {
      // categories fetch failure is non-critical
    }
  }, [dispatch]);

  const fetchNews = useCallback(async (params: {
    topicId: string;
    categoryId: string;
    date: string;
    search: string;
    page: number;
  }) => {
    dispatch({ type: 'FETCH_START' });
    try {
      const res = await api.get<IApiResponse<INewsItem>>('/api/news', {
        topic: params.topicId,
        category: params.categoryId,
        date: params.date,
        search: params.search || undefined,
        page: params.page,
        pageSize: 10,
      });
      dispatch({ type: 'FETCH_SUCCESS', items: res.data, pagination: res.pagination });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', error: err as { code: string; message: string } });
    }
  }, [dispatch]);

  const loadMore = useCallback(async () => {
    const nextPage = state.page + 1;
    if (state.pagination && nextPage > state.pagination.totalPages) return;

    dispatch({ type: 'LOAD_MORE_START' });
    try {
      const res = await api.get<IApiResponse<INewsItem>>('/api/news', {
        topic: state.currentTopicId,
        category: state.currentCategoryId,
        date: state.date,
        search: state.search || undefined,
        page: nextPage,
        pageSize: 10,
      });
      dispatch({ type: 'LOAD_MORE_SUCCESS', items: res.data, pagination: res.pagination });
    } catch (err) {
      dispatch({ type: 'LOAD_MORE_ERROR', error: err as { code: string; message: string } });
    }
  }, [state.page, state.pagination, state.currentTopicId, state.currentCategoryId, state.date, state.search, dispatch]);

  const refreshNews = useCallback(async () => {
    const key = `${state.currentTopicId}_${state.currentCategoryId}_${state.date}`;

    // 1. Trigger background generation
    await api.post<{ status: string; key: string }>('/api/news/generate', {
      topicId: state.currentTopicId,
      categoryId: state.currentCategoryId,
      date: state.date,
    });

    // 2. Poll until done
    let attempts = 0;
    while (attempts < 60) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const status = await api.get<{ status: string; itemsCount?: number; error?: string }>(
          `/api/news/generate-status?topicId=${state.currentTopicId}&categoryId=${state.currentCategoryId}&date=${state.date}`,
        );
        if (status.status === 'done') {
          break;
        }
        if (status.status === 'error') {
          throw new Error(status.error ?? '生成失败');
        }
      } catch (err) {
        throw err;
      }
      attempts++;
    }

    // 3. Reload news from DB
    await fetchNews({
      topicId: state.currentTopicId,
      categoryId: state.currentCategoryId,
      date: state.date,
      search: state.search,
      page: 1,
    });
  }, [state.currentTopicId, state.currentCategoryId, state.date, state.search, fetchNews]);

  const selectItem = useCallback((item: INewsItem) => {
    dispatch({ type: 'SELECT_ITEM', item });
  }, [dispatch]);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, [dispatch]);

  const setTopic = useCallback((topicId: string) => {
    dispatch({ type: 'SET_TOPIC', topicId });
  }, [dispatch]);

  const setCategory = useCallback((categoryId: string) => {
    dispatch({ type: 'SET_CATEGORY', categoryId });
  }, [dispatch]);

  const setDate = useCallback((date: string) => {
    dispatch({ type: 'SET_DATE', date });
  }, [dispatch]);

  const setSearch = useCallback((search: string) => {
    dispatch({ type: 'SET_SEARCH', search });
  }, [dispatch]);

  return {
    ...state,
    fetchTopics,
    fetchCategories,
    fetchNews,
    loadMore,
    refreshNews,
    selectItem,
    clearSelection,
    setTopic,
    setCategory,
    setDate,
    setSearch,
  };
}
