import { AppState, Meal, HealthMetric, getMoodEmoji, getDefaultAppState } from './models';
import { Storage } from './storage';

export class FileManager {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  exportToTxt(): void {
    const state = this.storage.getState();
    const lines: string[] = [];

    lines.push('=== HealthFit Progress Report ===');
    lines.push(`Exported: ${new Date().toLocaleString()}`);
    lines.push('');

    lines.push('--- Profile ---');
    lines.push(`Name: ${state.profile.name || 'Not set'}`);
    lines.push(`Daily Calorie Goal: ${state.goals.dailyCalorieGoal} kcal`);
    lines.push(`Target Weight: ${state.goals.targetWeight} ${state.profile.weightUnit}`);
    lines.push(`Protein Target: ${state.goals.proteinTarget}g`);
    lines.push(`Carb Target: ${state.goals.carbTarget}g`);
    lines.push(`Fat Target: ${state.goals.fatTarget}g`);
    lines.push(`Daily Water Goal: ${state.profile.dailyWaterGoal} glasses`);
    lines.push('');

    const mealsByDate = this.groupMealsByDate(state.meals);
    const sortedDates = Array.from(mealsByDate.keys()).sort().reverse();

    if (sortedDates.length > 0) {
      lines.push('--- Meals ---');
      for (const date of sortedDates) {
        const dateMeals = mealsByDate.get(date)!;
        lines.push('');
        lines.push(`Meals - ${date}:`);
        for (const meal of dateMeals) {
          const time = new Date(meal.timestamp).toLocaleTimeString();
          lines.push(`  ${time} [${meal.mealType}]: ${meal.name} | Calories: ${meal.calories} | P: ${meal.protein}g | C: ${meal.carbs}g | F: ${meal.fat}g`);
        }
      }
      lines.push('');
    }

    if (state.healthMetrics.length > 0) {
      lines.push('--- Health Metrics ---');
      const sortedMetrics = [...state.healthMetrics].sort((a, b) => b.date.localeCompare(a.date));
      for (const metric of sortedMetrics) {
        lines.push('');
        lines.push(`Health Metrics - ${metric.date}:`);
        if (metric.weight !== null) lines.push(`  Weight: ${metric.weight} ${state.profile.weightUnit}`);
        if (metric.steps !== null) lines.push(`  Steps: ${metric.steps}`);
        if (metric.sleep !== null) lines.push(`  Sleep: ${metric.sleep} hours`);
        if (metric.mood !== null) lines.push(`  Mood: ${getMoodEmoji(metric.mood)}`);
      }
      lines.push('');
    }

    const totalMeals = state.meals.length;
    if (totalMeals > 0) {
      const totalCalories = state.meals.reduce((sum, m) => sum + m.calories, 0);
      const avgCalories = Math.round(totalCalories / totalMeals);

      lines.push('--- Weekly Summary ---');
      lines.push(`Average Calories per Meal: ${avgCalories}`);
      lines.push(`Total Meals Logged: ${totalMeals}`);
      lines.push('');
    }

    lines.push(`Last Updated: ${state.lastUpdated}`);

    const content = lines.join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthfit_export_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  importFromTxt(file: File): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        try {
          const content = e.target?.result as string;
          const state = this.parseTxtContent(content);
          this.storage.loadState(state);
          resolve(true);
        } catch (err) {
          reject(new Error('Failed to parse file: ' + (err instanceof Error ? err.message : 'Unknown error')));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  private parseTxtContent(content: string): AppState {
    const state = getDefaultAppState();
    const lines = content.split('\n');
    let currentSection = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line.startsWith('=== HealthFit Progress Report ===')) continue;
      if (line.startsWith('Exported:')) continue;
      if (line.startsWith('Last Updated:')) {
        const val = line.replace('Last Updated:', '').trim();
        state.lastUpdated = val;
        continue;
      }

      if (line === '--- Profile ---') { currentSection = 'profile'; continue; }
      if (line.startsWith('--- Meals')) { currentSection = 'meals_header'; continue; }
      if (line.startsWith('Meals -')) {
        currentSection = 'meals_date';
        continue;
      }
      if (line === '--- Health Metrics ---') { currentSection = 'metrics_header'; continue; }
      if (line.startsWith('Health Metrics -')) {
        currentSection = 'metrics_date';
        continue;
      }
      if (line === '--- Weekly Summary ---') { currentSection = 'summary'; continue; }

      if (currentSection === 'profile') {
        if (line.startsWith('Name:')) state.profile.name = line.replace('Name:', '').trim();
        else if (line.startsWith('Daily Calorie Goal:')) state.goals.dailyCalorieGoal = parseInt(line.replace('Daily Calorie Goal:', '').trim()) || 2000;
        else if (line.startsWith('Target Weight:')) {
          const val = line.replace('Target Weight:', '').trim();
          const num = parseFloat(val);
          if (!isNaN(num)) state.goals.targetWeight = num;
          if (val.includes('lbs')) state.profile.weightUnit = 'lbs';
        }
        else if (line.startsWith('Protein Target:')) state.goals.proteinTarget = parseInt(line.replace('Protein Target:', '').trim()) || 150;
        else if (line.startsWith('Carb Target:')) state.goals.carbTarget = parseInt(line.replace('Carb Target:', '').trim()) || 250;
        else if (line.startsWith('Fat Target:')) state.goals.fatTarget = parseInt(line.replace('Fat Target:', '').trim()) || 65;
        else if (line.startsWith('Daily Water Goal:')) state.profile.dailyWaterGoal = parseInt(line.replace('Daily Water Goal:', '').trim()) || 8;
      }

      if (currentSection === 'meals_date' && line.startsWith('  ')) {
        const meal = this.parseMealLine(line.trim());
        if (meal) state.meals.push(meal);
      }

      if (currentSection === 'metrics_date' && line.startsWith('  ')) {
        const parts = line.trim().split(':');
        const key = parts[0].trim().toLowerCase();
        const value = parts.slice(1).join(':').trim();
        const metric = state.healthMetrics.find(m => m.date === this.currentMetricsDate);
        if (metric) {
          if (key === 'weight') metric.weight = parseFloat(value) || null;
          else if (key === 'steps') metric.steps = parseInt(value) || null;
          else if (key === 'sleep') metric.sleep = parseFloat(value) || null;
          else if (key === 'mood') metric.mood = this.parseMoodEmoji(value);
        }
      }
    }

    return state;
  }

  private currentMetricsDate = '';

  private parseMealLine(line: string): Meal | null {
    const pattern = /(\d{1,2}:\d{2}:\d{2}\s*(?:AM|PM)?)\s*\[(\w+)\]:\s*(.+?)\s*\|\s*Calories:\s*(\d+)\s*\|\s*P:\s*(\d+)g\s*\|\s*C:\s*(\d+)g\s*\|\s*F:\s*(\d+)g/i;
    const match = line.match(pattern);
    if (!match) return null;
    return {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: match[3].trim(),
      calories: parseInt(match[4]) || 0,
      protein: parseInt(match[5]) || 0,
      carbs: parseInt(match[6]) || 0,
      fat: parseInt(match[7]) || 0,
      mealType: match[2].toLowerCase() as Meal['mealType'],
      timestamp: new Date().toISOString(),
    };
  }

  private parseMoodEmoji(emoji: string): 1 | 2 | 3 | 4 | 5 | null {
    const emojiMap: Record<string, 1 | 2 | 3 | 4 | 5> = {
      '\u{1F61E}': 1, '\u{1F610}': 2, '\u{1F642}': 3, '\u{1F60A}': 4, '\u{1F929}': 5,
    };
    return emojiMap[emoji] ?? null;
  }

  private groupMealsByDate(meals: Meal[]): Map<string, Meal[]> {
    const map = new Map<string, Meal[]>();
    for (const meal of meals) {
      const date = meal.timestamp.split('T')[0];
      if (!map.has(date)) map.set(date, []);
      map.get(date)!.push(meal);
    }
    return map;
  }
}
