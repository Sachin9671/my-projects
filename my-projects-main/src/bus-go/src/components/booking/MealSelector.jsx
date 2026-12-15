import React, { useState } from 'react';
import { FiCheckCircle, FiMinus, FiPlus, FiXCircle } from 'react-icons/fi';
import { MdRestaurantMenu } from 'react-icons/md';
import { MEAL_CATEGORIES, MEAL_ITEMS } from '../../data';
import { calcMealPrice, formatCurrency, getDistanceMealTier } from '../../utils';

export default function MealSelector({
  distanceKm = 240,
  passengerCount = 1,
  selectedMealId = null,
  mealQuantity = 1,
  onSelectMeal,
  onChangeQuantity,
}) {
  const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'healthy' | 'fastfood'
  const { km, kmSurcharge, tierLabel } = getDistanceMealTier(distanceKm);
  const maxQty = Math.max(1, Number(passengerCount) || 1);

  const selectedMeal = MEAL_ITEMS.find((m) => m.id === selectedMealId) || null;
  const selectedUnitPrice = selectedMeal ? calcMealPrice(selectedMeal, km) : 0;

  const visibleCategories =
    activeCategory === 'all'
      ? MEAL_CATEGORIES
      : MEAL_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <div className="rounded-2xl border-2 border-rose-200/80 dark:border-rose-900/60 bg-gradient-to-br from-rose-50/60 via-white to-amber-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/20 p-5 space-y-5">
      {/* Header & KM Distance Meal Pricing Info */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm shadow-rose-600/25">
            <MdRestaurantMenu className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Add Food / Meal in Ticket
              </h3>
              <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Included in Ticket Price
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Route Distance: <strong>{km} km ({tierLabel})</strong> • Meal prices include{' '}
              <strong>+{formatCurrency(kmSurcharge)}</strong> KM journey meal service charge (short routes add a small charge, long routes add a bigger charge).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedMeal ? (
            <button
              type="button"
              onClick={() => onSelectMeal(null)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600 transition-colors"
            >
              <FiXCircle className="h-3.5 w-3.5" /> Remove Meal
            </button>
          ) : (
            <span className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-500">
              Optional • No Meal Selected
            </span>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Meals (12)' },
            { id: 'healthy', label: 'A) Healthy Food (6)' },
            { id: 'fastfood', label: 'B) Fast Food (6)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                activeCategory === tab.id
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Selected Meal Summary + Quantity */}
        {selectedMeal && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 text-xs">
            <span className="font-bold text-emerald-900 dark:text-emerald-200">
              Selected: {selectedMeal.name} ({formatCurrency(selectedUnitPrice * mealQuantity)})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeQuantity(Math.max(1, mealQuantity - 1))}
                disabled={mealQuantity <= 1}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                aria-label="Decrease meal quantity"
              >
                <FiMinus className="h-3 w-3" />
              </button>
              <span className="w-6 text-center font-mono font-extrabold text-emerald-950 dark:text-white">
                {mealQuantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(Math.min(maxQty, mealQuantity + 1))}
                disabled={mealQuantity >= maxQty}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                aria-label="Increase meal quantity"
              >
                <FiPlus className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Meal Categories & Photo Cards */}
      <div className="space-y-5">
        {visibleCategories.map((cat) => {
          const items = MEAL_ITEMS.filter((m) => m.category === cat.id);
          return (
            <div key={cat.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`badge ${cat.badgeColor}`}>{cat.title}</span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {cat.subtitle}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((meal) => {
                  const isSelected = selectedMealId === meal.id;
                  const unitPrice = calcMealPrice(meal, km);
                  return (
                    <button
                      key={meal.id}
                      type="button"
                      onClick={() => onSelectMeal(isSelected ? null : meal.id)}
                      className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 shadow-md shadow-emerald-500/15 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-rose-400 hover:shadow-sm'
                      }`}
                    >
                      {/* Food Photo */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <img
                          src={meal.photo}
                          alt={meal.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 to-transparent" />

                        {/* Veg / Egg Dot */}
                        <span
                          className="absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded bg-white/95 shadow-sm"
                          title={meal.veg ? 'Vegetarian' : 'Contains Egg'}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              meal.veg ? 'bg-emerald-600' : 'bg-amber-600'
                            }`}
                          />
                        </span>

                        {/* Tag */}
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                          {meal.tag}
                        </span>

                        {/* Price Pill on Photo */}
                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-white drop-shadow">
                            {meal.name}
                          </span>
                          <span className="rounded-lg bg-amber-400 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-950 shadow">
                            {formatCurrency(unitPrice)}
                          </span>
                        </div>
                      </div>

                      {/* Details */}
                      <div className="flex flex-1 flex-col justify-between p-3 space-y-2">
                        <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                          {meal.description}
                        </p>
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="text-slate-400">
                            Base {formatCurrency(meal.basePrice)} + {formatCurrency(kmSurcharge)} ({km} km)
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-extrabold ${
                              isSelected
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <FiCheckCircle className="h-3.5 w-3.5" /> Selected
                              </>
                            ) : (
                              '+ Add Meal'
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
