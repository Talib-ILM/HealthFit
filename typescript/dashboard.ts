import { getTodayString, formatDate, MealType, createMeal, getMoodEmoji, MoodLevel } from './models';
import { Storage } from './storage';

export class Dashboard {
  private storage: Storage;
  private onNavigate: (page: string) => void;

  constructor(storage: Storage, onNavigate: (page: string) => void) {
    this.storage = storage;
    this.onNavigate = onNavigate;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';
    const today = getTodayString();
    const state = this.storage.getState();
    const todayMeals = this.storage.getMealsForDate(today);
    const todayMetric = this.storage.getHealthMetricForDate(today);

    const totals = todayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const calPct = Math.min((totals.calories / state.goals.dailyCalorieGoal) * 100, 100);
    const waterPct = Math.min((state.profile.waterIntake / state.profile.dailyWaterGoal) * 100, 100);

    container.innerHTML = `
      <div class="page-header">
        <h1>Dashboard</h1>
        <p class="subtitle">${formatDate(today)}${state.profile.name ? ' - ' + state.profile.name : ''}</p>
      </div>

      <div class="dashboard-grid">
        <div class="dashboard-main">
          <div class="calorie-ring-card">
            <div class="calorie-ring-wrapper">
              <svg class="calorie-ring" viewBox="0 0 120 120" aria-label="Calorie progress ring">
                <circle class="ring-bg" cx="60" cy="60" r="52"/>
                <circle class="ring-fill" cx="60" cy="60" r="52"
                  stroke-dasharray="${2 * Math.PI * 52}"
                  stroke-dashoffset="${2 * Math.PI * 52 * (1 - calPct / 100)}"/>
              </svg>
              <div class="ring-text">
                <span class="ring-value">${totals.calories}</span>
                <span class="ring-label">kcal</span>
              </div>
            </div>
            <div class="ring-details">
              <div class="ring-detail-item">
                <span class="detail-label">Goal</span>
                <span class="detail-value">${state.goals.dailyCalorieGoal} kcal</span>
              </div>
              <div class="ring-detail-item">
                <span class="detail-label">Remaining</span>
                <span class="detail-value ${totals.calories > state.goals.dailyCalorieGoal ? 'over-goal' : ''}">${Math.max(state.goals.dailyCalorieGoal - totals.calories, 0)} kcal</span>
              </div>
            </div>
          </div>

          <div class="macro-bars-card">
            <h3>Macros</h3>
            <div class="macro-bar-item">
              <div class="macro-bar-header">
                <span>Protein</span>
                <span>${totals.protein}g / ${state.goals.proteinTarget}g</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill protein-fill" style="width: ${Math.min((totals.protein / state.goals.proteinTarget) * 100, 100)}%"></div>
              </div>
            </div>
            <div class="macro-bar-item">
              <div class="macro-bar-header">
                <span>Carbs</span>
                <span>${totals.carbs}g / ${state.goals.carbTarget}g</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill carbs-fill" style="width: ${Math.min((totals.carbs / state.goals.carbTarget) * 100, 100)}%"></div>
              </div>
            </div>
            <div class="macro-bar-item">
              <div class="macro-bar-header">
                <span>Fat</span>
                <span>${totals.fat}g / ${state.goals.fatTarget}g</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill fat-fill" style="width: ${Math.min((totals.fat / state.goals.fatTarget) * 100, 100)}%"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="dashboard-side">
          <div class="water-card">
            <h3>Water Intake</h3>
            <div class="water-display">
              ${Array.from({ length: state.profile.dailyWaterGoal }, (_, i) => `
                <button class="water-glass ${i < state.profile.waterIntake ? 'filled' : ''}" data-index="${i}" aria-label="Glass ${i + 1} ${i < state.profile.waterIntake ? 'filled' : 'empty'}">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="${i < state.profile.waterIntake ? '#2E7D32' : 'none'}" stroke="#2E7D32" stroke-width="2">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                  </svg>
                </button>
              `).join('')}
            </div>
            <p class="water-count">${state.profile.waterIntake} / ${state.profile.dailyWaterGoal} glasses</p>
          </div>

          <div class="today-metrics-card">
            <h3>Today's Metrics</h3>
            <div class="metrics-mini-grid">
              <div class="metric-mini">
                <span class="metric-mini-label">Weight</span>
                <span class="metric-mini-value">${todayMetric?.weight !== null && todayMetric?.weight !== undefined ? todayMetric.weight + ' ' + state.profile.weightUnit : '-'}</span>
              </div>
              <div class="metric-mini">
                <span class="metric-mini-label">Steps</span>
                <span class="metric-mini-value">${todayMetric?.steps !== null && todayMetric?.steps !== undefined ? todayMetric.steps.toLocaleString() : '-'}</span>
              </div>
              <div class="metric-mini">
                <span class="metric-mini-label">Sleep</span>
                <span class="metric-mini-value">${todayMetric?.sleep !== null && todayMetric?.sleep !== undefined ? todayMetric.sleep + ' hrs' : '-'}</span>
              </div>
              <div class="metric-mini">
                <span class="metric-mini-label">Mood</span>
                <span class="metric-mini-value">${todayMetric?.mood !== null && todayMetric?.mood !== undefined ? getMoodEmoji(todayMetric.mood as MoodLevel) : '-'}</span>
              </div>
            </div>
          </div>

          <div class="recent-meals-card">
            <h3>Recent Meals</h3>
            ${todayMeals.length === 0 ? '<p class="empty-state-small">No meals logged today</p>' : ''}
            ${todayMeals.slice(-3).reverse().map(meal => {
              const time = new Date(meal.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              return `
                <div class="recent-meal-item">
                  <div class="recent-meal-info">
                    <span class="recent-meal-name">${meal.name}</span>
                    <span class="recent-meal-time">${meal.mealType} - ${time}</span>
                  </div>
                  <span class="recent-meal-cal">${meal.calories} kcal</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="quick-log-section">
        <h2>Quick Log Meal</h2>
        <form id="quick-add-form" class="quick-add-form">
          <div class="form-row">
            <div class="form-group">
              <label for="q-meal-name">Meal Name</label>
              <input type="text" id="q-meal-name" placeholder="e.g., Oatmeal" required aria-label="Quick log meal name">
            </div>
            <div class="form-group">
              <label for="q-meal-type">Type</label>
              <select id="q-meal-type" aria-label="Quick log meal type">
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <div class="form-group">
              <label for="q-meal-cal">Calories</label>
              <input type="number" id="q-meal-cal" min="0" placeholder="0" required aria-label="Quick log calories">
            </div>
            <div class="form-group">
              <label for="q-meal-pro">Protein (g)</label>
              <input type="number" id="q-meal-pro" min="0" value="0" aria-label="Quick log protein">
            </div>
            <div class="form-group">
              <label for="q-meal-carb">Carbs (g)</label>
              <input type="number" id="q-meal-carb" min="0" value="0" aria-label="Quick log carbs">
            </div>
            <div class="form-group">
              <label for="q-meal-fat">Fat (g)</label>
              <input type="number" id="q-meal-fat" min="0" value="0" aria-label="Quick log fat">
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Add Meal</button>
        </form>
      </div>
    `;

    this.attachEventListeners(container);
  }

  private attachEventListeners(container: HTMLElement): void {
    container.querySelectorAll('.water-glass').forEach(glass => {
      glass.addEventListener('click', (e: Event) => {
        const target = e.currentTarget as HTMLElement;
        const index = parseInt(target.getAttribute('data-index') || '0');
        const state = this.storage.getState();
        const newCount = index + 1 === state.profile.waterIntake ? index : index + 1;
        this.storage.setWaterIntake(newCount);
        this.render(container);
      });
    });

    const quickForm = container.querySelector('#quick-add-form') as HTMLFormElement | null;
    if (quickForm) {
      quickForm.addEventListener('submit', (e: Event) => {
        e.preventDefault();
        const nameEl = quickForm.querySelector('#q-meal-name') as HTMLInputElement;
        const typeEl = quickForm.querySelector('#q-meal-type') as HTMLSelectElement;
        const calEl = quickForm.querySelector('#q-meal-cal') as HTMLInputElement;
        const proEl = quickForm.querySelector('#q-meal-pro') as HTMLInputElement;
        const carbEl = quickForm.querySelector('#q-meal-carb') as HTMLInputElement;
        const fatEl = quickForm.querySelector('#q-meal-fat') as HTMLInputElement;

        const name = nameEl.value.trim();
        if (!name) return;

        const meal = createMeal(
          name,
          parseInt(calEl.value) || 0,
          parseInt(proEl.value) || 0,
          parseInt(carbEl.value) || 0,
          parseInt(fatEl.value) || 0,
          typeEl.value as MealType
        );

        this.storage.addMeal(meal);
        quickForm.reset();
        this.render(container);
      });
    }
  }
}
