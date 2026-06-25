import { MoodLevel, getMoodEmoji, getTodayString, createHealthMetric, getWeekDates } from './models';
import { Storage } from './storage';

export class HealthMetrics {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';
    const today = getTodayString();
    const state = this.storage.getState();
    const todayMetric = this.storage.getHealthMetricForDate(today) || createHealthMetric(today);
    const unit = state.profile.weightUnit;

    container.innerHTML = `
      <div class="page-header">
        <h1>Health Metrics</h1>
        <p class="subtitle">Track your daily wellness</p>
      </div>

      <div class="metrics-input-grid">
        <div class="metric-input-card">
          <div class="metric-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" stroke-width="2"><path d="M6.5 6.5m-3.5 0a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/><line x1="4" y1="17" x2="4" y2="11"/><line x1="20" y1="17" x2="20" y2="11"/></svg>
          </div>
          <h3>Weight</h3>
          <div class="metric-input-row">
            <input type="number" id="weight-input" step="0.1" min="0" max="500" value="${todayMetric.weight ?? ''}" placeholder="Enter weight" aria-label="Weight in ${unit}">
            <span class="metric-unit">${unit}</span>
          </div>
          <button class="btn btn-sm btn-primary save-metric-btn" data-metric="weight">Save</button>
        </div>

        <div class="metric-input-card">
          <div class="metric-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          </div>
          <h3>Steps</h3>
          <div class="metric-input-row">
            <input type="number" id="steps-input" step="100" min="0" max="100000" value="${todayMetric.steps ?? ''}" placeholder="Enter steps" aria-label="Step count">
            <span class="metric-unit">steps</span>
          </div>
          <button class="btn btn-sm btn-primary save-metric-btn" data-metric="steps">Save</button>
        </div>

        <div class="metric-input-card">
          <div class="metric-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          </div>
          <h3>Sleep</h3>
          <div class="metric-input-row">
            <input type="number" id="sleep-input" step="0.5" min="0" max="24" value="${todayMetric.sleep ?? ''}" placeholder="Hours" aria-label="Sleep hours">
            <span class="metric-unit">hrs</span>
          </div>
          <button class="btn btn-sm btn-primary save-metric-btn" data-metric="sleep">Save</button>
        </div>

        <div class="metric-input-card">
          <div class="metric-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
          </div>
          <h3>Mood</h3>
          <div class="mood-selector" role="radiogroup" aria-label="Mood selection">
            ${[1, 2, 3, 4, 5].map(level => `
              <button class="mood-btn ${todayMetric.mood === level ? 'selected' : ''}" data-mood="${level}" role="radio" aria-checked="${todayMetric.mood === level}" aria-label="Mood level ${level}">
                <span class="mood-emoji">${getMoodEmoji(level as MoodLevel)}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="trends-section">
        <h2>Trends (Last 7 Days)</h2>
        <div class="trends-grid">
          <div class="trend-card">
            <h3>Weight Trend</h3>
            <div class="trend-chart" id="weight-trend">
              ${this.renderTrendChart('weight', unit)}
            </div>
          </div>
          <div class="trend-card">
            <h3>Steps Trend</h3>
            <div class="trend-chart" id="steps-trend">
              ${this.renderTrendChart('steps', 'steps')}
            </div>
          </div>
          <div class="trend-card">
            <h3>Sleep Trend</h3>
            <div class="trend-chart" id="sleep-trend">
              ${this.renderTrendChart('sleep', 'hrs')}
            </div>
          </div>
          <div class="trend-card">
            <h3>Mood Trend</h3>
            <div class="trend-chart mood-trend" id="mood-trend">
              ${this.renderMoodTrend()}
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners(container);
  }

  private renderTrendChart(metric: 'weight' | 'steps' | 'sleep', unit: string): string {
    const dates = getWeekDates();
    const values: Array<{ date: string; value: number | null }> = dates.map(d => {
      const m = this.storage.getHealthMetricForDate(d);
      return { date: d, value: m ? m[metric] : null };
    });

    const validValues = values.filter(v => v.value !== null).map(v => v.value as number);
    if (validValues.length === 0) return '<p class="empty-trend">No data yet</p>';

    const maxVal = Math.max(...validValues);
    const minVal = Math.min(...validValues);
    const range = maxVal - minVal || 1;

    return values.map(v => {
      if (v.value === null) return `<div class="trend-bar-container"><div class="trend-bar null-bar" style="height:0%"></div><span class="trend-label">${v.date.split('-')[2]}</span></div>`;
      const heightPct = ((v.value - minVal) / range) * 80 + 20;
      return `
        <div class="trend-bar-container">
          <div class="trend-bar" style="height: ${heightPct}%">
            <span class="trend-value">${v.value}${unit === 'steps' ? '' : ''}</span>
          </div>
          <span class="trend-label">${v.date.split('-')[2]}</span>
        </div>
      `;
    }).join('');
  }

  private renderMoodTrend(): string {
    const dates = getWeekDates();
    return dates.map(d => {
      const m = this.storage.getHealthMetricForDate(d);
      if (!m || m.mood === null) return `<div class="mood-trend-item empty-mood"><span class="trend-label">${d.split('-')[2]}</span><span>-</span></div>`;
      return `<div class="mood-trend-item"><span class="trend-label">${d.split('-')[2]}</span><span class="mood-emoji">${getMoodEmoji(m.mood)}</span></div>`;
    }).join('');
  }

  private attachEventListeners(container: HTMLElement): void {
    container.querySelectorAll('.save-metric-btn').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        const target = e.currentTarget as HTMLElement;
        const metricType = target.getAttribute('data-metric');
        this.handleSaveMetric(metricType, container);
      });
    });

    container.querySelectorAll('.mood-btn').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        const target = e.currentTarget as HTMLElement;
        const moodLevel = parseInt(target.getAttribute('data-mood') || '3') as MoodLevel;
        const today = getTodayString();
        this.storage.updateHealthMetric(today, { mood: moodLevel });
        container.querySelectorAll('.mood-btn').forEach(b => {
          b.classList.remove('selected');
          b.setAttribute('aria-checked', 'false');
        });
        target.classList.add('selected');
        target.setAttribute('aria-checked', 'true');
      });
    });
  }

  private handleSaveMetric(type: string | null, container: HTMLElement): void {
    const today = getTodayString();
    const updates: Record<string, number | null> = {};

    if (type === 'weight') {
      const input = container.querySelector('#weight-input') as HTMLInputElement;
      updates.weight = input.value ? parseFloat(input.value) : null;
    } else if (type === 'steps') {
      const input = container.querySelector('#steps-input') as HTMLInputElement;
      updates.steps = input.value ? parseInt(input.value) : null;
    } else if (type === 'sleep') {
      const input = container.querySelector('#sleep-input') as HTMLInputElement;
      updates.sleep = input.value ? parseFloat(input.value) : null;
    }

    this.storage.updateHealthMetric(today, updates);
    this.render(container);
  }
}
