const istOffsetMilliseconds = 330 * 60 * 1000;

/** Calculates midnight IST at the beginning of the 30-day dashboard chart range. */
export function getLastThirtyDaysStart() {
  const todayInIst = new Date(Date.now() + istOffsetMilliseconds)
    .toISOString()
    .slice(0, 10);
  const todayStart = new Date(`${todayInIst}T00:00:00.000+05:30`);
  return new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
}

/** Builds a contiguous 30-day IST registration series from daily MongoDB counts. */
export function buildThirtyDayRegistrationSeries(
  rangeStart: Date,
  dailyCounts: { _id: string; count: number }[],
) {
  const dailyCountByDate = new Map(
    dailyCounts.map(({ _id, count }) => [_id, count]),
  );
  const firstDate = new Date(
    `${new Date(rangeStart.getTime() + istOffsetMilliseconds).toISOString().slice(0, 10)}T00:00:00.000Z`,
  );
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date(firstDate);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, registrations: dailyCountByDate.get(key) ?? 0 };
  });
}
