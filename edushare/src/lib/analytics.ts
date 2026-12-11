import type { Material, MaterialWithStats, PublicUser, Review } from './types';
import { round1 } from './utils';

/** п. 4.1.1 ТЗ «Аналитика», а) и б): средняя оценка и количество отзывов по материалу */
export function materialStats(materials: Material[], reviews: Review[], users: PublicUser[]): MaterialWithStats[] {
  const byMaterial = new Map<string, number[]>();
  for (const rv of reviews) {
    const arr = byMaterial.get(rv.materialId) ?? [];
    arr.push(rv.rating);
    byMaterial.set(rv.materialId, arr);
  }
  const userMap = new Map(users.map((u) => [u.id, u]));
  return materials.map((m) => {
    const ratings = byMaterial.get(m.id) ?? [];
    const author = userMap.get(m.authorId);
    return {
      ...m,
      authorName: author?.name ?? 'Удалённый пользователь',
      official: author?.role === 'teacher',
      reviewCount: ratings.length,
      avgRating: ratings.length ? round1(ratings.reduce((a, b) => a + b, 0) / ratings.length) : null,
    };
  });
}

export interface AuthorRating {
  authorId: string;
  name: string;
  materials: number;
  rated: number;
  rating: number | null;
  downloads: number;
  reviews: number;
}

/** в) рейтинг авторов — среднее из средних оценок их материалов (учитываются материалы, у которых есть отзывы) */
export function authorRatings(stats: MaterialWithStats[]): AuthorRating[] {
  const map = new Map<string, AuthorRating & { sum: number }>();
  for (const m of stats) {
    const a = map.get(m.authorId) ?? {
      authorId: m.authorId, name: m.authorName, materials: 0, rated: 0, rating: null, downloads: 0, reviews: 0, sum: 0,
    };
    a.materials += 1;
    a.downloads += m.downloads;
    a.reviews += m.reviewCount;
    if (m.avgRating !== null) { a.rated += 1; a.sum += m.avgRating; }
    map.set(m.authorId, a);
  }
  return [...map.values()]
    .map(({ sum, ...a }) => ({ ...a, rating: a.rated ? round1(sum / a.rated) : null }))
    .sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0) || y.downloads - x.downloads);
}

export interface DisciplineStat {
  discipline: string;
  materials: number;
  rating: number | null;
  downloads: number;
  reviews: number;
}

/** г) популярность дисциплин: количество материалов и средний рейтинг */
export function disciplineStats(stats: MaterialWithStats[]): DisciplineStat[] {
  const map = new Map<string, DisciplineStat & { sum: number; rated: number }>();
  for (const m of stats) {
    const d = map.get(m.discipline) ?? { discipline: m.discipline, materials: 0, rating: null, downloads: 0, reviews: 0, sum: 0, rated: 0 };
    d.materials += 1;
    d.downloads += m.downloads;
    d.reviews += m.reviewCount;
    if (m.avgRating !== null) { d.rated += 1; d.sum += m.avgRating; }
    map.set(m.discipline, d);
  }
  return [...map.values()]
    .map(({ sum, rated, ...d }) => ({ ...d, rating: rated ? round1(sum / rated) : null }))
    .sort((a, b) => b.materials - a.materials || b.downloads - a.downloads);
}

/** Топ материалов: по рейтингу, при равенстве — по числу отзывов и скачиваниям */
export function topMaterials(stats: MaterialWithStats[], limit = 10): MaterialWithStats[] {
  return [...stats]
    .filter((m) => m.avgRating !== null)
    .sort((a, b) => (b.avgRating! - a.avgRating!) || b.reviewCount - a.reviewCount || b.downloads - a.downloads)
    .slice(0, limit);
}

export function uploadsByMonth(stats: MaterialWithStats[]): { month: string; count: number }[] {
  const map = new Map<string, number>();
  for (const m of stats) {
    const key = m.createdAt.slice(0, 7);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, count]) => {
      const [y, mo] = k.split('-');
      return { month: `${mo}.${y.slice(2)}`, count };
    });
}

export function ratingDistribution(reviews: Review[]): { rating: string; count: number }[] {
  return [1, 2, 3, 4, 5].map((r) => ({ rating: `${r}★`, count: reviews.filter((x) => x.rating === r).length }));
}
