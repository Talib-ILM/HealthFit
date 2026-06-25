export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export type WeightUnit = 'kg' | 'lbs';

export interface Meal {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType: MealType;
  timestamp: string;
}

export interface HealthMetric {
  date: string;
  weight: number | null;
  steps: number | null;
  sleep: number | null;
  mood: MoodLevel | null;
}

export interface UserProfile {
  name: string;
  weightUnit: WeightUnit;
  dailyWaterGoal: number;
  waterIntake: number;
}

export interface Goals {
  dailyCalorieGoal: number;
  targetWeight: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
}

export interface DailyLog {
  date: string;
  meals: Meal[];
  waterIntake: number;
  metrics: HealthMetric;
}

export interface AppState {
  profile: UserProfile;
  goals: Goals;
  meals: Meal[];
  healthMetrics: HealthMetric[];
  lastUpdated: string;
}

export function getDefaultAppState(): AppState {
  return {
    profile: {
      name: '',
      weightUnit: 'kg',
      dailyWaterGoal: 8,
      waterIntake: 0,
    },
    goals: {
      dailyCalorieGoal: 2000,
      targetWeight: 70,
      proteinTarget: 150,
      carbTarget: 250,
      fatTarget: 65,
    },
    meals: [],
    healthMetrics: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function createMeal(
  name: string,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  mealType: MealType
): Meal {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    name,
    calories,
    protein,
    carbs,
    fat,
    mealType,
    timestamp: new Date().toISOString(),
  };
}

export function createHealthMetric(date: string): HealthMetric {
  return {
    date,
    weight: null,
    steps: null,
    sleep: null,
    mood: null,
  };
}

export function getMoodEmoji(mood: MoodLevel): string {
  const emojis: Record<MoodLevel, string> = {
    1: '\u{1F61E}',
    2: '\u{1F610}',
    3: '\u{1F642}',
    4: '\u{1F60A}',
    5: '\u{1F929}',
  };
  return emojis[mood];
}

export function getTodayString(): string {
  return new Date().toISOString().split('T')[0];
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getWeekDates(): string[] {
  const dates: string[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}
