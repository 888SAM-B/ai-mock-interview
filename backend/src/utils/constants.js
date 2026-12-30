export const DEFAULT_INTERVIEW_CATEGORIES = [
  {
    key: 'core_skill_based',
    name: 'Core Skill-Based',
    description: 'Technical fundamentals, core stack proficiency, algorithms, and role-critical concepts.',
    isDefault: true,
    defaultEnabled: true,
    defaultCount: 3,
  },
  {
    key: 'resume_project_based',
    name: 'Resume & Project-Based',
    description: 'Deep dives into architecture, trade-offs, ownership, and metrics from your listed projects.',
    isDefault: true,
    defaultEnabled: true,
    defaultCount: 2,
  },
  {
    key: 'scenario_based',
    name: 'Scenario-Based',
    description: 'Real-world debugging, scaling, incident handling, and situational decision-making.',
    isDefault: true,
    defaultEnabled: true,
    defaultCount: 2,
  },
  {
    key: 'corporate_adaptability',
    name: 'Corporate & Adaptability',
    description: 'Cross-functional collaboration, communication, conflict resolution, and growth mindset.',
    isDefault: true,
    defaultEnabled: true,
    defaultCount: 1,
  },
];

export const ALLOWED_DIFFICULTIES = ['easy', 'medium', 'hard'];
export const INTERVIEW_STATUSES = ['configured', 'generating', 'in_progress', 'evaluating', 'completed', 'failed'];
export const MAX_TOTAL_QUESTIONS = 25;
export const MAX_QUESTIONS_PER_CATEGORY = 10;
export const MIN_TOTAL_QUESTIONS = 1;
