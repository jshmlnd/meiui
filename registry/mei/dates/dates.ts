"use client";

import { useSyncExternalStore } from "react";

export const dayOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
// by the calendar and not by 24 hours, which are not a day when the clocks change
export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes());
export const addMonths = (date: Date, months: number) => {
  const last = new Date(date.getFullYear(), date.getMonth() + months + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), last), date.getHours(), date.getMinutes());
};
export const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** The first day of the week a date is in. `first` is 0 for Sunday, 1 for Monday. */
export const weekOf = (date: Date, first: number) => addDays(dayOf(date), -((date.getDay() - first + 7) % 7));
/** The six weeks a month is drawn with. */
export const monthDays = (month: Date, first: number) => {
  const start = weekOf(new Date(month.getFullYear(), month.getMonth(), 1), first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};
/** Whole days between two dates, by the calendar. */
export const daysBetween = (from: Date, to: Date) => Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000);

const subscribe = (changed: () => void) => {
  const timer = setInterval(changed, 60000);
  return () => clearInterval(timer);
};
/** Midnight of today as a number, or 0 on a page from the server, which can't know the visitor's day. */
export const useToday = () => useSyncExternalStore(subscribe, () => dayOf(new Date()).getTime(), () => 0);
