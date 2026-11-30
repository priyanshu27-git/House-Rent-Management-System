import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * Custom Warm Editorial calendar date picker.
 *
 * Props:
 *  - label        (string)   Field label text
 *  - value        (string)   Selected date as ISO YYYY-MM-DD (or empty)
 *  - onChange     (function) Callback receiving YYYY-MM-DD string
 *  - minDate      (string)   Earliest selectable date as YYYY-MM-DD (defaults to today)
 *  - placeholder  (string)   Input placeholder (default "DD/MM/YYYY")
 *  - required     (boolean)  Whether the field is required
 */

/* ── helpers ─────────────────────────────────────────────────────── */

const toLocalDate = (isoStr) => {
  if (!isoStr) return null;
  const datePart = String(isoStr).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  const [y, m, d] = datePart.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const toISO = (date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const toDDMMYYYY = (isoStr) => {
  if (!isoStr) return "";
  const datePart = String(isoStr).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return "";
  const [y, m, d] = datePart.split("-");
  return `${d}/${m}/${y}`;
};

const todayISO = () => toISO(new Date());

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/* ── component ───────────────────────────────────────────────────── */

const DatePickerField = ({
  label,
  value = "",
  onChange,
  minDate,
  placeholder = "DD/MM/YYYY",
  required = false,
}) => {
  const effectiveMinDate = minDate || todayISO();
  const minDateObj = useMemo(() => toLocalDate(effectiveMinDate), [effectiveMinDate]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => {
    const d = value ? toLocalDate(value) : new Date();
    return d.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    const d = value ? toLocalDate(value) : new Date();
    return d.getMonth();
  });

  const containerRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // When value changes externally, sync the view to that month
  useEffect(() => {
    if (value) {
      const d = toLocalDate(value);
      if (d) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  /* ── navigation ────────────────────────────────────────────────── */

  const canGoPrev = useMemo(() => {
    // Can go prev if the previous month contains at least one day >= minDate
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const lastDayOfPrev = new Date(prevYear, prevMonth + 1, 0);
    return lastDayOfPrev >= minDateObj;
  }, [viewMonth, viewYear, minDateObj]);

  const goNext = useCallback(() => {
    setViewMonth((m) => {
      if (m === 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return m + 1;
    });
  }, []);

  const goPrev = useCallback(() => {
    if (!canGoPrev) return;
    setViewMonth((m) => {
      if (m === 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      return m - 1;
    });
  }, [canGoPrev]);

  /* ── calendar grid ─────────────────────────────────────────────── */

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    // Leading blanks
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    return cells;
  }, [viewYear, viewMonth]);

  const isDisabled = useCallback(
    (day) => {
      if (!day) return true;
      const date = new Date(viewYear, viewMonth, day);
      // Compare date-only (strip time): set minDateObj to start of day
      const minStart = new Date(minDateObj.getFullYear(), minDateObj.getMonth(), minDateObj.getDate());
      return date < minStart;
    },
    [viewYear, viewMonth, minDateObj]
  );

  const isSelected = useCallback(
    (day) => {
      if (!day || !value) return false;
      const sel = toLocalDate(value);
      return (
        sel.getFullYear() === viewYear &&
        sel.getMonth() === viewMonth &&
        sel.getDate() === day
      );
    },
    [value, viewYear, viewMonth]
  );

  const isToday = useCallback(
    (day) => {
      if (!day) return false;
      const now = new Date();
      return (
        now.getFullYear() === viewYear &&
        now.getMonth() === viewMonth &&
        now.getDate() === day
      );
    },
    [viewYear, viewMonth]
  );

  const handleDayClick = useCallback(
    (day) => {
      if (isDisabled(day)) return;
      const iso = toISO(new Date(viewYear, viewMonth, day));
      onChange(iso);
      setOpen(false);
    },
    [viewYear, viewMonth, onChange, isDisabled]
  );

  /* ── quick-select pills ─────────────────────────────────────────── */

  const quickPicks = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const minStart = new Date(
      minDateObj.getFullYear(),
      minDateObj.getMonth(),
      minDateObj.getDate()
    );
    const picks = [];

    const addDays = (d, n) => {
      const r = new Date(d);
      r.setDate(r.getDate() + n);
      return r;
    };

    const tomorrow = addDays(today, 1);
    if (tomorrow >= minStart) {
      picks.push({ label: "Tomorrow", date: tomorrow });
    }

    const plus3 = addDays(today, 3);
    if (plus3 >= minStart) {
      picks.push({ label: "+3 Days", date: plus3 });
    }

    const nextMonth1 = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    if (nextMonth1 >= minStart) {
      picks.push({ label: "Next Month 1st", date: nextMonth1 });
    }

    return picks;
  }, [minDateObj]);

  const handleQuickPick = useCallback(
    (date) => {
      const iso = toISO(date);
      onChange(iso);
      setViewYear(date.getFullYear());
      setViewMonth(date.getMonth());
      setOpen(false);
    },
    [onChange]
  );

  /* ── month label ────────────────────────────────────────────────── */

  const monthLabel = new Date(viewYear, viewMonth).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  /* ── render ─────────────────────────────────────────────────────── */

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-xs font-semibold text-slate-600 mb-1">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {/* Display input */}
      <div
        className="flex items-center w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70 text-sm cursor-pointer transition-all hover:border-stone-300 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600"
        onClick={() => setOpen((o) => !o)}
      >
        <Calendar className="w-4 h-4 text-emerald-600 mr-2 shrink-0" />
        <span className={value ? "text-slate-900" : "text-slate-400"}>
          {value ? toDDMMYYYY(value) : placeholder}
        </span>
        <div className="ml-auto flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="p-0.5 rounded-md hover:bg-stone-200/70 text-slate-400 hover:text-slate-600 transition-colors"
              aria-label="Clear date"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hidden native input for form validation when required */}
      {required && (
        <input
          type="text"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
      )}

      {/* Calendar popover */}
      {open && (
        <div className="absolute z-30 mt-2 left-0 w-[290px] sm:w-[300px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-stone-200 shadow-lg p-4 select-none">
          {/* Month & Year header */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={goPrev}
              className="p-1.5 rounded-lg hover:bg-stone-100 text-slate-600 disabled:text-stone-300 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-slate-900">{monthLabel}</span>
            <button
              type="button"
              onClick={goNext}
              className="p-1.5 rounded-lg hover:bg-stone-100 text-slate-600 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-0 mb-1">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-semibold text-slate-400 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Date cells */}
          <div className="grid grid-cols-7 gap-0">
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <div key={`blank-${idx}`} className="h-9" />;
              }

              const disabled = isDisabled(day);
              const selected = isSelected(day);
              const todayRing = isToday(day) && !selected;

              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(day)}
                  className={`h-9 w-full flex items-center justify-center text-sm rounded-xl transition-all
                    ${
                      selected
                        ? "bg-emerald-600 text-white font-semibold shadow-sm"
                        : disabled
                        ? "text-stone-300 cursor-not-allowed"
                        : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                    }
                    ${todayRing ? "ring-1 ring-emerald-500" : ""}
                  `}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Quick-select pills */}
          {quickPicks.length > 0 && (
            <div className="mt-3 pt-3 border-t border-stone-100 flex flex-wrap gap-2">
              {quickPicks.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => handleQuickPick(qp.date)}
                  className="px-3 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200 hover:border-emerald-300 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-all cursor-pointer"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DatePickerField;
