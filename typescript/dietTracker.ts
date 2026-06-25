import { Meal, MealType, createMeal, getTodayString } from './models';
import { Storage } from './storage';

export class DietTracker {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';
    const today = getTodayString();
    const todayMeals = this.storage.getMealsForDate(today);
    const state = this.storage.getState();

    const totals = this.calculateTotals(todayMeals);

    container.innerHTML = `
      <div class="page-header">
        <h1>Diet Tracker</h1>
        <p class="subtitle">Track your daily nutrition</p>
      </div>

      <div class="diet-summary-cards">
        <div class="summary-card">
          <div class="summary-label">Calories</div>
          <div class="summary-value">${totals.calories}</div>
          <div class="summary-sublabel">of ${state.goals.dailyCalorieGoal} kcal goal</div>
          <div class="progress-bar">
            <div class="progress-fill calories-fill" style="width: ${Math.min((totals.calories / state.goals.dailyCalorieGoal) * 100, 100)}%"></div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Protein</div>
          <div class="summary-value">${totals.protein}g</div>
          <div class="summary-sublabel">of ${state.goals.proteinTarget}g goal</div>
          <div class="progress-bar">
            <div class="progress-fill protein-fill" style="width: ${Math.min((totals.protein / state.goals.proteinTarget) * 100, 100)}%"></div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Carbs</div>
          <div class="summary-value">${totals.carbs}g</div>
          <div class="summary-sublabel">of ${state.goals.carbTarget}g goal</div>
          <div class="progress-bar">
            <div class="progress-fill carbs-fill" style="width: ${Math.min((totals.carbs / state.goals.carbTarget) * 100, 100)}%"></div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Fat</div>
          <div class="summary-value">${totals.fat}g</div>
          <div class="summary-sublabel">of ${state.goals.fatTarget}g goal</div>
          <div class="progress-bar">
            <div class="progress-fill fat-fill" style="width: ${Math.min((totals.fat / state.goals.fatTarget) * 100, 100)}%"></div>
          </div>
        </div>
      </div>

      <div class="add-meal-section">
        <h2>Add Meal</h2>
        <form id="add-meal-form" class="meal-form">
          <div class="form-row">
            <div class="form-group">
              <label for="meal-name">Meal Name</label>
              <input type="text" id="meal-name" placeholder="e.g., Grilled Chicken Salad" required aria-label="Meal name">
            </div>
            <div class="form-group">
              <label for="meal-type">Meal Type</label>
              <select id="meal-type" required aria-label="Meal type">
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
          </div>
          <div class="form-row form-row-4">
            <div class="form-group">
              <label for="meal-calories">Calories (kcal)</label>
              <input type="number" id="meal-calories" min="0" max="10000" placeholder="0" required aria-label="Calories">
            </div>
            <div class="form-group">
              <label for="meal-protein">Protein (g)</label>
              <input type="number" id="meal-protein" min="0" max="1000" placeholder="0" required aria-label="Protein grams">
            </div>
            <div class="form-group">
              <label for="meal-carbs">Carbs (g)</label>
              <input type="number" id="meal-carbs" min="0" max="1000" placeholder="0" required aria-label="Carbs grams">
            </div>
            <div class="form-group">
              <label for="meal-fat">Fat (g)</label>
              <input type="number" id="meal-fat" min="0" max="1000" placeholder="0" required aria-label="Fat grams">
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Add Meal</button>
        </form>
      </div>

      <div class="quick-log-section">
        <h2>Quick Log</h2>
        <div class="quick-log-buttons">
          <button class="btn btn-quick-log" data-name="Apple" data-cal="95" data-pro="0" data-carb="25" data-fat="0" data-type="snack">Apple (95 kcal)</button>
          <button class="btn btn-quick-log" data-name="Banana" data-cal="105" data-pro="1" data-carb="27" data-fat="0" data-type="snack">Banana (105 kcal)</button>
          <button class="btn btn-quick-log" data-name="Chicken Breast" data-cal="165" data-pro="31" data-carb="0" data-fat="4" data-type="lunch">Chicken Breast (165 kcal)</button>
          <button class="btn btn-quick-log" data-name="Rice (1 cup)" data-cal="206" data-pro="4" data-carb="45" data-fat="0" data-type="lunch">Rice - 1 cup (206 kcal)</button>
          <button class="btn btn-quick-log" data-name="Egg (large)" data-cal="78" data-pro="6" data-carb="1" data-fat="5" data-type="breakfast">Egg - large (78 kcal)</button>
          <button class="btn btn-quick-log" data-name="Oatmeal" data-cal="150" data-pro="5" data-carb="27" data-fat="3" data-type="breakfast">Oatmeal (150 kcal)</button>
          <button class="btn btn-quick-log" data-name="Greek Yogurt" data-cal="100" data-pro="17" data-carb="6" data-fat="0" data-type="snack">Greek Yogurt (100 kcal)</button>
          <button class="btn btn-quick-log" data-name="Protein Shake" data-cal="120" data-pro="25" data-carb="3" data-fat="1" data-type="snack">Protein Shake (120 kcal)</button>
        </div>
      </div>

      <div class="meal-log-section">
        <h2>Today's Meals</h2>
        ${todayMeals.length === 0 ? '<p class="empty-state">No meals logged today. Add your first meal above!</p>' : ''}
        <div id="meal-list" class="meal-list">
          ${todayMeals.map(meal => this.renderMealItem(meal)).join('')}
        </div>
      </div>

      <div class="weekly-chart-section">
        <h2>Weekly Overview</h2>
        <div class="weekly-chart" id="weekly-chart">
          ${this.renderWeeklyChart()}
        </div>
      </div>
    `;

    this.attachEventListeners(container);
  }

  private renderMealItem(meal: Meal): string {
    const time = new Date(meal.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const typeColors: Record<MealType, string> = {
      breakfast: 'badge-breakfast',
      lunch: 'badge-lunch',
      dinner: 'badge-dinner',
      snack: 'badge-snack',
    };
    return `
      <div class="meal-item" data-meal-id="${meal.id}">
        <div class="meal-item-header">
          <span class="meal-badge ${typeColors[meal.mealType]}">${meal.mealType}</span>
          <span class="meal-time">${time}</span>
          <div class="meal-actions">
            <button class="btn-icon edit-meal-btn" data-meal-id="${meal.id}" aria-label="Edit meal" title="Edit meal">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon delete-meal-btn" data-meal-id="${meal.id}" aria-label="Delete meal" title="Delete meal">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
        <div class="meal-item-name">${meal.name}</div>
        <div class="meal-item-macros">
          <span class="macro-cal">${meal.calories} kcal</span>
          <span class="macro-p">P: ${meal.protein}g</span>
          <span class="macro-c">C: ${meal.carbs}g</span>
          <span class="macro-f">F: ${meal.fat}g</span>
        </div>
      </div>
    `;
  }

  private renderWeeklyChart(): string {
    const state = this.storage.getState();
    const today = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let maxCalories = state.goals.dailyCalorieGoal;

    const weekData: Array<{ day: string; calories: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const meals = this.storage.getMealsForDate(dateStr);
      const totalCal = meals.reduce((sum, m) => sum + m.calories, 0);
      if (totalCal > maxCalories) maxCalories = totalCal;
      weekData.push({ day: days[d.getDay()], calories: totalCal });
    }

    return weekData.map(d => {
      const heightPct = maxCalories > 0 ? (d.calories / maxCalories) * 100 : 0;
      return `
        <div class="chart-bar-container">
          <div class="chart-bar" style="height: ${heightPct}%" data-calories="${d.calories}">
            <span class="chart-value">${d.calories}</span>
          </div>
          <span class="chart-label">${d.day}</span>
        </div>
      `;
    }).join('');
  }

  private calculateTotals(meals: Meal[]): { calories: number; protein: number; carbs: number; fat: number } {
    return meals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        protein: acc.protein + meal.protein,
        carbs: acc.carbs + meal.carbs,
        fat: acc.fat + meal.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  private attachEventListeners(container: HTMLElement): void {
    const form = container.querySelector('#add-meal-form') as HTMLFormElement | null;
    if (form) {
      form.addEventListener('submit', (e: Event) => {
        e.preventDefault();
        this.handleAddMeal(form);
      });
    }

    container.querySelectorAll('.btn-quick-log').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        const target = e.currentTarget as HTMLElement;
        this.handleQuickLog(target);
      });
    });

    container.querySelectorAll('.delete-meal-btn').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const target = e.currentTarget as HTMLElement;
        const mealId = target.getAttribute('data-meal-id');
        if (mealId && confirm('Delete this meal?')) {
          this.storage.removeMeal(mealId);
          this.render(container);
        }
      });
    });

    container.querySelectorAll('.edit-meal-btn').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const target = e.currentTarget as HTMLElement;
        const mealId = target.getAttribute('data-meal-id');
        if (mealId) this.handleEditMeal(mealId, container);
      });
    });
  }

  private handleAddMeal(form: HTMLFormElement): void {
    const nameEl = form.querySelector('#meal-name') as HTMLInputElement;
    const typeEl = form.querySelector('#meal-type') as HTMLSelectElement;
    const calEl = form.querySelector('#meal-calories') as HTMLInputElement;
    const proEl = form.querySelector('#meal-protein') as HTMLInputElement;
    const carbEl = form.querySelector('#meal-carbs') as HTMLInputElement;
    const fatEl = form.querySelector('#meal-fat') as HTMLInputElement;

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
    form.reset();
    this.render(form.closest('.page-content') as HTMLElement);
  }

  private handleQuickLog(btn: HTMLElement): void {
    const meal = createMeal(
      btn.getAttribute('data-name') || '',
      parseInt(btn.getAttribute('data-cal') || '0'),
      parseInt(btn.getAttribute('data-pro') || '0'),
      parseInt(btn.getAttribute('data-carb') || '0'),
      parseInt(btn.getAttribute('data-fat') || '0'),
      (btn.getAttribute('data-type') || 'snack') as MealType
    );
    this.storage.addMeal(meal);

    const pageContent = btn.closest('.page-content') as HTMLElement | null;
    if (pageContent) this.render(pageContent);
  }

  private handleEditMeal(mealId: string, container: HTMLElement): void {
    const state = this.storage.getState();
    const meal = state.meals.find(m => m.id === mealId);
    if (!meal) return;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-label="Edit meal">
        <div class="modal-header">
          <h3>Edit Meal</h3>
          <button class="btn-icon modal-close" aria-label="Close">&times;</button>
        </div>
        <form id="edit-meal-form" class="modal-body">
          <div class="form-group">
            <label for="edit-name">Meal Name</label>
            <input type="text" id="edit-name" value="${meal.name}" required>
          </div>
          <div class="form-group">
            <label for="edit-type">Meal Type</label>
            <select id="edit-type" required>
              <option value="breakfast" ${meal.mealType === 'breakfast' ? 'selected' : ''}>Breakfast</option>
              <option value="lunch" ${meal.mealType === 'lunch' ? 'selected' : ''}>Lunch</option>
              <option value="dinner" ${meal.mealType === 'dinner' ? 'selected' : ''}>Dinner</option>
              <option value="snack" ${meal.mealType === 'snack' ? 'selected' : ''}>Snack</option>
            </select>
          </div>
          <div class="form-row form-row-4">
            <div class="form-group">
              <label for="edit-cal">Calories</label>
              <input type="number" id="edit-cal" min="0" value="${meal.calories}" required>
            </div>
            <div class="form-group">
              <label for="edit-pro">Protein (g)</label>
              <input type="number" id="edit-pro" min="0" value="${meal.protein}" required>
            </div>
            <div class="form-group">
              <label for="edit-carb">Carbs (g)</label>
              <input type="number" id="edit-carb" min="0" value="${meal.carbs}" required>
            </div>
            <div class="form-group">
              <label for="edit-fat">Fat (g)</label>
              <input type="number" id="edit-fat" min="0" value="${meal.fat}" required>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary modal-close">Cancel</button>
            <button type="submit" class="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('.modal-close')?.addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e: Event) => { if (e.target === modal) modal.remove(); });

    const editForm = modal.querySelector('#edit-meal-form') as HTMLFormElement;
    editForm.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      this.storage.updateMeal(mealId, {
        name: (editForm.querySelector('#edit-name') as HTMLInputElement).value.trim(),
        mealType: (editForm.querySelector('#edit-type') as HTMLSelectElement).value as MealType,
        calories: parseInt((editForm.querySelector('#edit-cal') as HTMLInputElement).value) || 0,
        protein: parseInt((editForm.querySelector('#edit-pro') as HTMLInputElement).value) || 0,
        carbs: parseInt((editForm.querySelector('#edit-carb') as HTMLInputElement).value) || 0,
        fat: parseInt((editForm.querySelector('#edit-fat') as HTMLInputElement).value) || 0,
      });
      modal.remove();
      this.render(container);
    });
  }
}
