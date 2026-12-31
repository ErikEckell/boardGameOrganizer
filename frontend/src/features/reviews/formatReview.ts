const averageFormatter = new Intl.NumberFormat('es', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatAverage(average: number): string {
  return averageFormatter.format(average);
}

export function formatReviewCount(reviewCount: number): string {
  return reviewCount === 1 ? '1 reseña' : `${String(reviewCount)} reseñas`;
}
