import { AppState, getDefaultAppState } from './models';

const STORAGE_KEY = 'healthfit_data';

export class Storage {
  private static instance: Storage;
  private state: AppState;
  private listeners: Array<() => void> = [];

  private constructor() {
    this.state = this.loadFromStorage();
  }

  static getInstance(): Storage {
    if (!Storage.instance) {
      Storage.instance = new Storage();
    }
    return Storage.instance;
  }

  private loadFromStorage(): AppState {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data) as AppState;
        return this.validateState(parsed);
      }
    } catch {
      console.warn('Failed to load data from localStorage, using defaults');
    }
    return getDefaultAppState();
  }

  private validateState(state: AppState): AppState {
    const defaults = getDefaultAppState();
    return {
      profile: { ...defaults.profile, ...state.profile },
      goals: { ...defaults.goals, ...state.goals },
      meals: Array.isArray(state.meals) ? state.meals : [],
      healthMetrics: Array.isArray(state.healthMetrics) ? state.healthMetrics : [],
      lastUpdated: state.lastUpdated || new Date().toISOString(),
    };
  }

  private saveToStorage(): void {
    try {
      this.state.lastUpdated = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      this.notifyListeners();
    } catch (e) {
      console.error('Failed to save data to localStorage:', e);
    }
  }

  getState(): AppState {
    return { ...this.state };
  }

  updateProfile(profile: Partial<AppState['profile']>): void {
    this.state.profile = { ...this.state.profile, ...profile };
    this.saveToStorage();
  }

  updateGoals(goals: Partial<AppState['goals']>): void {
    this.state.goals = { ...this.state.goals, ...goals };
    this.saveToStorage();
  }

  addMeal(meal: AppState['meals'][0]): void {
    this.state.meals.push(meal);
    this.saveToStorage();
  }

  removeMeal(mealId: string): void {
    this.state.meals = this.state.meals.filter(m => m.id !== mealId);
    this.saveToStorage();
  }

  updateMeal(mealId: string, updates: Partial<AppState['meals'][0]>): void {
    const index = this.state.meals.findIndex(m => m.id === mealId);
    if (index !== -1) {
      this.state.meals[index] = { ...this.state.meals[index], ...updates };
      this.saveToStorage();
    }
  }

  getMealsForDate(date: string): AppState['meals'] {
    return this.state.meals.filter(m => m.timestamp.startsWith(date));
  }

  updateHealthMetric(date: string, metric: Partial<AppState['healthMetrics'][0]>): void {
    const existing = this.state.healthMetrics.find(m => m.date === date);
    if (existing) {
      Object.assign(existing, metric);
    } else {
      this.state.healthMetrics.push({
        date,
        weight: null,
        steps: null,
        sleep: null,
        mood: null,
        ...metric,
      });
    }
    this.saveToStorage();
  }

  getHealthMetricForDate(date: string): AppState['healthMetrics'][0] | undefined {
    return this.state.healthMetrics.find(m => m.date === date);
  }

  getHealthMetricsForWeek(): AppState['healthMetrics'] {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    return this.state.healthMetrics.filter(m => m.date >= weekAgoStr);
  }

  setWaterIntake(count: number): void {
    this.state.profile.waterIntake = count;
    this.saveToStorage();
  }

  loadState(state: AppState): void {
    this.state = this.validateState(state);
    this.saveToStorage();
  }

  clearAllData(): void {
    this.state = getDefaultAppState();
    localStorage.removeItem(STORAGE_KEY);
    this.notifyListeners();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }
}
