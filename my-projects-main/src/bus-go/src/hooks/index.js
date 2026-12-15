import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  getDepartureSlot,
  getTodayISO,
  parseDurationMinutes,
  parseTimeMinutes,
} from '../utils';
import { CITIES } from '../data';

/**
 * Persist React state cleanly into browser LocalStorage.
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}

/**
 * Search buses by source, destination, date, and minimum available seats.
 */
export function useBusSearch(buses = [], initialCriteria = {}) {
  const [criteria, setCriteria] = useState({
    source: initialCriteria.source || '',
    destination: initialCriteria.destination || '',
    date: initialCriteria.date || getTodayISO(),
    passengers: Number(initialCriteria.passengers) || 1,
  });

  const availableCities = useMemo(() => {
    const citySet = new Set(CITIES);
    buses.forEach((b) => {
      if (b.source) citySet.add(b.source);
      if (b.destination) citySet.add(b.destination);
    });
    return Array.from(citySet).sort();
  }, [buses]);

  const results = useMemo(() => {
    const src = criteria.source.trim().toLowerCase();
    const dst = criteria.destination.trim().toLowerCase();
    const today = getTodayISO();

    return buses.filter((bus) => {
      if (src && bus.source.toLowerCase() !== src) return false;
      if (dst && bus.destination.toLowerCase() !== dst) return false;

      // Reject past dates unless date matches bus's explicit date
      if (criteria.date && criteria.date < today && bus.date !== criteria.date) {
        return false;
      }

      const availableCount = (bus.seats || []).filter((s) => s.status === 'available').length;
      if (availableCount < (Number(criteria.passengers) || 1)) return false;

      return true;
    });
  }, [buses, criteria]);

  return { criteria, setCriteria, results, availableCities };
}

export const DEFAULT_FILTERS = {
  maxPrice: 2500,
  busTypes: [],
  departureSlots: [],
  minRating: 0,
  amenities: [],
  sortBy: 'price-asc',
};

/**
 * Filter and sort bus search results across 6 sort options.
 */
export function useFilters(buses = []) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.maxPrice < 2500) count += 1;
    if (filters.busTypes.length > 0) count += filters.busTypes.length;
    if (filters.departureSlots.length > 0) count += filters.departureSlots.length;
    if (filters.minRating > 0) count += 1;
    if (filters.amenities.length > 0) count += filters.amenities.length;
    return count;
  }, [filters]);

  const filtered = useMemo(() => {
    const list = buses.filter((bus) => {
      if (bus.price > filters.maxPrice) return false;

      if (filters.busTypes.length > 0 && !filters.busTypes.includes(bus.type)) {
        return false;
      }

      if (filters.departureSlots.length > 0) {
        const slot = getDepartureSlot(bus.departureTime);
        if (!filters.departureSlots.includes(slot)) return false;
      }

      if (filters.minRating > 0 && bus.rating < filters.minRating) {
        return false;
      }

      if (filters.amenities.length > 0) {
        const busAmenities = bus.amenities || [];
        const hasAll = filters.amenities.every((a) => busAmenities.includes(a));
        if (!hasAll) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating-desc':
          return b.rating - a.rating;
        case 'departure-asc':
          return parseTimeMinutes(a.departureTime) - parseTimeMinutes(b.departureTime);
        case 'departure-desc':
          return parseTimeMinutes(b.departureTime) - parseTimeMinutes(a.departureTime);
        case 'duration-asc':
          return parseDurationMinutes(a.duration) - parseDurationMinutes(b.duration);
        default:
          return 0;
      }
    });
  }, [buses, filters]);

  return { filters, setFilters, resetFilters, activeFilterCount, filtered };
}

/**
 * Slice an array into pages with safe bounds handling.
 */
export function usePagination(items = [], itemsPerPage = 8) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return items.slice(start, start + itemsPerPage);
  }, [items, currentPage, itemsPerPage]);

  const goToPage = useCallback(
    (page) => {
      const target = Math.min(Math.max(1, page), totalPages);
      setCurrentPage(target);
    },
    [totalPages]
  );

  return {
    currentPage,
    totalPages,
    totalItems: items.length,
    paginatedItems,
    goToPage,
    setCurrentPage,
  };
}

/**
 * Reusable form state, validation, and submission hook.
 */
export function useForm(initialValues = {}, validateFn) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setValues((prev) => ({ ...prev, [name]: nextValue }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  }, []);

  const setFieldValue = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  }, []);

  const handleBlur = useCallback(
    (e) => {
      const { name } = e.target;
      setTouched((prev) => ({ ...prev, [name]: true }));
      if (validateFn) {
        const validationErrors = validateFn(values);
        if (validationErrors[name]) {
          setErrors((prev) => ({ ...prev, [name]: validationErrors[name] }));
        }
      }
    },
    [validateFn, values]
  );

  const handleSubmit = useCallback(
    (onValidSubmit) => (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (validateFn) {
        const validationErrors = validateFn(values);
        setErrors(validationErrors);
        const allTouched = Object.keys(values).reduce((acc, k) => ({ ...acc, [k]: true }), {});
        setTouched(allTouched);
        if (Object.keys(validationErrors).length > 0) {
          return;
        }
      }
      onValidSubmit(values);
    },
    [validateFn, values]
  );

  const resetForm = useCallback(
    (nextValues = initialValues) => {
      setValues(nextValues);
      setErrors({});
      setTouched({});
    },
    [initialValues]
  );

  return {
    values,
    errors,
    touched,
    setValues,
    setErrors,
    setFieldValue,
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
  };
}
