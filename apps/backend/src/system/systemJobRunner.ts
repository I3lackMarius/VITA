import { generateSystemInsights } from './systemInsightsService';
import { evaluateAlerts } from './alertEngine';

class SystemJobRunner {
  startScheduledJobs() {
    generateSystemInsights().catch((err) => {
      console.error('[system] Failed to generate initial system insights', err);
    });
    evaluateAlerts().catch((err) => {
      console.error('[system] Failed to evaluate initial alerts', err);
    });

    setInterval(() => {
      generateSystemInsights().catch((err) => {
        console.error('[system] Failed to generate system insights', err);
      });
    }, 6 * 60 * 60 * 1000);

    setInterval(() => {
      evaluateAlerts().catch((err) => {
        console.error('[system] Failed to evaluate alerts', err);
      });
    }, 30 * 60 * 1000);
  }
}

export const systemJobRunner = new SystemJobRunner();
