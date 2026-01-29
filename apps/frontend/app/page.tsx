import { fetchDashboard } from '../lib/api';

const STATUS_PATH = '/api/v1/dashboard/status';
const FINANCE_PATH = '/api/v1/dashboard/finance-snapshot';
const TASKS_PATH = '/api/v1/dashboard/tasks-focus';
const GOALS_PATH = '/api/v1/dashboard/goal-progress';
const PERSONAL_PATH = '/api/v1/dashboard/personal-state';
const SYSTEM_PATH = '/api/v1/dashboard/system-insights';

type StatusPayload = {
  date: string;
  week: string;
  systemStatus: 'green' | 'yellow' | 'red';
  alerts: { domain: string; message: string }[];
};

type FinancePayload = {
  netWorth: number;
  deltaMonth: number;
  liquidity: number;
  savingRate: number;
  burnRate: number;
  runwayMonths: number;
  asOf: string;
};

type TasksPayload = {
  tasks: { id: string; title: string; priority: 'high' | 'medium' | 'low'; dueDate?: string }[];
  openCount: number;
  overdueCount: number;
};

type GoalsPayload = {
  goal: { id: string; name: string; progress: number; delta30d: number } | null;
  nextAction: string | null;
};

type PersonalPayload = {
  energy: number;
  habit: { name: string; doneToday: boolean };
  focusScore: number;
};

type SystemPayload = {
  usage: { topSections: string[]; actionsCount: Record<string, number> };
  performance: { homepageP95Ms: number | null; slowOperations: string[] };
  errors: { count: number; byDomain: Record<string, number> };
};

async function StatusCard() {
  const data = await fetchDashboard<StatusPayload>(STATUS_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>Status</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Status</h2>
      <div className="status">
        <span className={`status-dot ${data.systemStatus}`} />
        <span className="value">{data.systemStatus.toUpperCase()}</span>
      </div>
      <p className="meta">{data.date} · {data.week}</p>
      <ul>
        {data.alerts.length === 0 ? (
          <li>Nessun alert attivo</li>
        ) : (
          data.alerts.map((alert) => (
            <li key={`${alert.domain}-${alert.message}`}>
              <span>{alert.domain}</span>
              {alert.message}
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

async function FinanceCard() {
  const data = await fetchDashboard<FinancePayload>(FINANCE_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>Finanza</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Finanza</h2>
      <div className="value">€ {data.netWorth.toFixed(0)}</div>
      <div className="meta">Liquidità € {data.liquidity.toFixed(0)} · Runway {data.runwayMonths.toFixed(1)} mesi</div>
      <ul>
        <li><span>Delta mese</span>€ {data.deltaMonth.toFixed(0)}</li>
        <li><span>Saving rate</span>{data.savingRate.toFixed(1)}%</li>
        <li><span>Burn rate</span>€ {data.burnRate.toFixed(0)}</li>
      </ul>
    </section>
  );
}

async function TasksCard() {
  const data = await fetchDashboard<TasksPayload>(TASKS_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>Task focus</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Task focus</h2>
      <div className="value">{data.openCount} aperti</div>
      <div className="meta">{data.overdueCount} in ritardo</div>
      <ul>
        {data.tasks.length === 0 ? (
          <li>Nessuna task prioritaria</li>
        ) : (
          data.tasks.map((task) => (
            <li key={task.id}>
              <span>{task.title}</span>
              {task.priority}
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

async function GoalsCard() {
  const data = await fetchDashboard<GoalsPayload>(GOALS_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>Obiettivi</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Obiettivi</h2>
      {data.goal ? (
        <>
          <div className="value">{data.goal.progress}%</div>
          <div className="meta">{data.goal.name}</div>
          <div className="tag">{data.nextAction}</div>
        </>
      ) : (
        <p className="meta">Nessun obiettivo attivo</p>
      )}
    </section>
  );
}

async function PersonalCard() {
  const data = await fetchDashboard<PersonalPayload>(PERSONAL_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>Stato personale</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Stato personale</h2>
      <div className="value">{data.energy}/5</div>
      <div className="meta">Focus score {data.focusScore.toFixed(1)}</div>
      <ul>
        <li><span>Habits</span>{data.habit.name}</li>
        <li><span>Completato</span>{data.habit.doneToday ? 'Sì' : 'No'}</li>
      </ul>
    </section>
  );
}

async function SystemCard() {
  const data = await fetchDashboard<SystemPayload>(SYSTEM_PATH);
  if (!data) {
    return (
      <section className="card">
        <h2>System insights</h2>
        <p className="meta">Dati non disponibili</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>System insights</h2>
      <div className="value">{data.errors.count} errori</div>
      <div className="meta">Top sezioni: {data.usage.topSections.join(', ') || 'n/a'}</div>
      <ul>
        {Object.keys(data.usage.actionsCount).length === 0 ? (
          <li>Nessuna attività recente</li>
        ) : (
          Object.entries(data.usage.actionsCount).map(([key, value]) => (
            <li key={key}>
              <span>{key}</span>
              {value}
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

export default function HomePage() {
  return (
    <main>
      <header>
        <span className="badge">life os · v0</span>
        <h1>VITA dashboard</h1>
        <p>
          Una vista sintetica dei tuoi sistemi personali. Ogni widget è alimentato da un endpoint dedicato e
          rimane indipendente dagli altri.
        </p>
      </header>
      <section className="grid">
        <StatusCard />
        <FinanceCard />
        <TasksCard />
        <GoalsCard />
        <PersonalCard />
        <SystemCard />
      </section>
    </main>
  );
}