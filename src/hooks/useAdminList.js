import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { reportPeriod } from '../utils/reportPeriod.mjs';

export function useAdminFilters(reset) {
  const { reportKey, filter: requested, from, to } = useLocalSearchParams();
  const applied = useRef();
  const [filter, setFilter] = useState(requested || 'all');
  const [dateFilter, setDateFilter] = useState({ month: '', from: from || '', to: to || '' });
  useFocusEffect(useCallback(() => {
    if (!reportKey || applied.current === reportKey) return;
    applied.current = reportKey;
    setFilter(requested || 'all');
    setDateFilter({ month: '', from: from || '', to: to || '' });
    reset();
  }, [reportKey, requested, from, to, reset]));
  return { filter, setFilter, dateFilter, setDateFilter };
}

export function useAdminList(fetchPage, key, filter, dateFilter) {
  const [rows, setRows] = useState([]);
  const [installers, setInstallers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const page = useRef(1);
  const request = useRef(0);
  const load = useCallback(async (refresh = false, append = false) => {
    const id = ++request.current;
    const next = append ? page.current + 1 : 1;
    setError('');
    setRefreshing(refresh || append);
    setLoading(!refresh && !append);
    if (!refresh && !append) setRows([]);
    try {
      const { data } = await fetchPage(filter, { ...reportPeriod('all', dateFilter), page: next });
      if (id !== request.current) return;
      page.current = next;
      setRows((old) => append ? [...old, ...data[key]] : data[key]);
      if (data.installers) setInstallers(data.installers);
      setHasMore(Boolean(data.has_more));
    } catch {
      if (id === request.current) setError('Unable to load results. Tap to retry.');
    } finally {
      if (id === request.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [fetchPage, key, filter, dateFilter]);
  useFocusEffect(useCallback(() => {
    load();
    return () => { request.current += 1; };
  }, [load]));
  return { rows, setRows, installers, loading, refreshing, hasMore, error, load };
}