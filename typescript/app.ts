import { Storage } from './storage';
import { FileManager } from './fileManager';
import { DietTracker } from './dietTracker';
import { HealthMetrics } from './healthMetrics';
import { Dashboard } from './dashboard';
import { WeightUnit } from './models';

class App {
  private storage: Storage;
  private fileManager: FileManager;
  private dietTracker: DietTracker;
  private healthMetrics: HealthMetrics;
  private dashboard: Dashboard;
  private currentPage: string = 'dashboard';
  private contentArea!: HTMLElement;
  private sidebar!: HTMLElement;
  private mobileMenuBtn!: HTMLButtonElement;

  constructor() {
    this.storage = Storage.getInstance();
    this.fileManager = new FileManager(this.storage);
    this.dietTracker = new DietTracker(this.storage);
    this.healthMetrics = new HealthMetrics(this.storage);
    this.dashboard = new Dashboard(this.storage, (page: string) => this.navigateTo(page));
  }

  init(): void {
    this.contentArea = document.getElementById('content') as HTMLElement;
    this.sidebar = document.getElementById('sidebar') as HTMLElement;
    this.mobileMenuBtn = document.getElementById('mobile-menu-btn') as HTMLButtonElement;

    this.setupNavigation();
    this.setupMobileMenu();
    this.setupFileActions();
    this.setupSettingsModal();

    this.storage.subscribe(() => {
      if (this.currentPage === 'dashboard') {
        this.renderCurrentPage();
      }
    });

    this.navigateTo('dashboard');
  }

  private setupNavigation(): void {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e: Event) => {
        const target = e.currentTarget as HTMLElement;
        const page = target.getAttribute('data-page');
        if (page) this.navigateTo(page);
      });
    });
  }

  private setupMobileMenu(): void {
    if (this.mobileMenuBtn) {
      this.mobileMenuBtn.addEventListener('click', () => {
        this.sidebar.classList.toggle('open');
      });
    }

    document.addEventListener('click', (e: Event) => {
      if (this.sidebar.classList.contains('open') &&
          !this.sidebar.contains(e.target as Node) &&
          e.target !== this.mobileMenuBtn) {
        this.sidebar.classList.remove('open');
      }
    });
  }

  private setupFileActions(): void {
    const exportBtn = document.getElementById('export-btn');
    const importBtn = document.getElementById('import-btn');
    const importFile = document.getElementById('import-file') as HTMLInputElement;
    const clearBtn = document.getElementById('clear-btn');

    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.fileManager.exportToTxt());
    }

    if (importBtn) {
      importBtn.addEventListener('click', () => importFile?.click());
    }

    if (importFile) {
      importFile.addEventListener('change', async (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];
        if (file) {
          try {
            await this.fileManager.importFromTxt(file);
            this.renderCurrentPage();
            alert('Data imported successfully!');
          } catch (err) {
            alert('Failed to import data: ' + (err instanceof Error ? err.message : 'Unknown error'));
          }
          target.value = '';
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
          this.storage.clearAllData();
          this.renderCurrentPage();
        }
      });
    }
  }

  private setupSettingsModal(): void {
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => this.showSettingsModal());
    }
  }

  private showSettingsModal(): void {
    const state = this.storage.getState();
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-label="Settings">
        <div class="modal-header">
          <h3>Settings</h3>
          <button class="btn-icon modal-close" aria-label="Close">&times;</button>
        </div>
        <form id="settings-form" class="modal-body">
          <div class="form-group">
            <label for="settings-name">Your Name</label>
            <input type="text" id="settings-name" value="${state.profile.name}" placeholder="Enter your name">
          </div>
          <div class="form-group">
            <label for="settings-weight-unit">Weight Unit</label>
            <select id="settings-weight-unit">
              <option value="kg" ${state.profile.weightUnit === 'kg' ? 'selected' : ''}>Kilograms (kg)</option>
              <option value="lbs" ${state.profile.weightUnit === 'lbs' ? 'selected' : ''}>Pounds (lbs)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="settings-cal-goal">Daily Calorie Goal</label>
            <input type="number" id="settings-cal-goal" min="0" max="10000" value="${state.goals.dailyCalorieGoal}">
          </div>
          <div class="form-group">
            <label for="settings-target-weight">Target Weight (${state.profile.weightUnit})</label>
            <input type="number" id="settings-target-weight" min="0" max="500" step="0.1" value="${state.goals.targetWeight}">
          </div>
          <div class="form-group">
            <label for="settings-protein">Protein Target (g)</label>
            <input type="number" id="settings-protein" min="0" max="1000" value="${state.goals.proteinTarget}">
          </div>
          <div class="form-group">
            <label for="settings-carbs">Carb Target (g)</label>
            <input type="number" id="settings-carbs" min="0" max="1000" value="${state.goals.carbTarget}">
          </div>
          <div class="form-group">
            <label for="settings-fat">Fat Target (g)</label>
            <input type="number" id="settings-fat" min="0" max="1000" value="${state.goals.fatTarget}">
          </div>
          <div class="form-group">
            <label for="settings-water">Daily Water Goal (glasses)</label>
            <input type="number" id="settings-water" min="1" max="20" value="${state.profile.dailyWaterGoal}">
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary modal-close">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Settings</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('.modal-close')?.addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e: Event) => { if (e.target === modal) modal.remove(); });

    const form = modal.querySelector('#settings-form') as HTMLFormElement;
    form.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      this.storage.updateProfile({
        name: (form.querySelector('#settings-name') as HTMLInputElement).value.trim(),
        weightUnit: (form.querySelector('#settings-weight-unit') as HTMLSelectElement).value as WeightUnit,
        dailyWaterGoal: parseInt((form.querySelector('#settings-water') as HTMLInputElement).value) || 8,
      });
      this.storage.updateGoals({
        dailyCalorieGoal: parseInt((form.querySelector('#settings-cal-goal') as HTMLInputElement).value) || 2000,
        targetWeight: parseFloat((form.querySelector('#settings-target-weight') as HTMLInputElement).value) || 70,
        proteinTarget: parseInt((form.querySelector('#settings-protein') as HTMLInputElement).value) || 150,
        carbTarget: parseInt((form.querySelector('#settings-carbs') as HTMLInputElement).value) || 250,
        fatTarget: parseInt((form.querySelector('#settings-fat') as HTMLInputElement).value) || 65,
      });
      modal.remove();
      this.renderCurrentPage();
    });
  }

  private navigateTo(page: string): void {
    this.currentPage = page;

    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-page') === page);
    });

    this.sidebar.classList.remove('open');
    this.renderCurrentPage();
  }

  private renderCurrentPage(): void {
    switch (this.currentPage) {
      case 'dashboard':
        this.dashboard.render(this.contentArea);
        break;
      case 'diet':
        this.dietTracker.render(this.contentArea);
        break;
      case 'metrics':
        this.healthMetrics.render(this.contentArea);
        break;
      default:
        this.dashboard.render(this.contentArea);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
