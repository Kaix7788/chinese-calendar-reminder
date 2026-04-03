export function createLunarConverter({ Lunar, Solar }) {
  function lunarToSolar(year, month, day, isLeapMonth) {
    try {
      const lunar = Lunar.fromYmd(year, isLeapMonth ? -month : month, day);
      const solar = lunar.getSolar();
      return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
    } catch {
      return null;
    }
  }

  function getSolarDatesForYears(lunarMonth, lunarDay, isLeapMonth, startYear, years) {
    const results = [];
    for (let y = startYear; y < startYear + years; y++) {
      const solar = lunarToSolar(y, lunarMonth, lunarDay, isLeapMonth);
      if (solar) results.push(solar);
    }
    return results;
  }

  function getNextSolarDate(lunarMonth, lunarDay, isLeapMonth, referenceDate) {
    const refYear = referenceDate.getFullYear();
    const refDay = new Date(refYear, referenceDate.getMonth(), referenceDate.getDate());
    const refTime = refDay.getTime();
    for (let y = refYear; y <= refYear + 2; y++) {
      const solar = lunarToSolar(y, lunarMonth, lunarDay, isLeapMonth);
      if (solar) {
        const solarDate = new Date(solar.year, solar.month - 1, solar.day);
        if (solarDate.getTime() >= refTime) return solar;
      }
    }
    return null;
  }

  function getDaysUntil(targetDate, referenceDate) {
    const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    const diff = target.getTime() - ref.getTime();
    return Math.round(diff / (1000 * 60 * 60 * 24));
  }

  return { lunarToSolar, getSolarDatesForYears, getNextSolarDate, getDaysUntil };
}
