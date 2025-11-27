import { apiClient } from './client';

export interface AnalyticsOverview {
  user: {
    level: number;
    xp: number;
    xpForNextLevel: number;
    xpProgress: number;
    totalTasksCompleted: number;
  };
  tasks: {
    total: number;
    completed: number;
    pending: number;
    inProgress: number;
    cancelled: number;
    overdue: number;
    completionRate: number;
  };
  xp: {
    totalEarned: number;
    currentLevel: number;
    currentXP: number;
  };
}

export interface ProductivityData {
  period: {
    days: number;
    startDate: string;
    endDate: string;
  };
  dailyTrend: Array<{
    date: string;
    created: number;
    completed: number;
    xpEarned: number;
  }>;
  weeklyAverages: {
    tasksCreated: number;
    tasksCompleted: number;
    xpEarned: number;
  };
  summary: {
    totalCreated: number;
    totalCompleted: number;
    totalXPEarned: number;
  };
}

export interface PriorityBreakdown {
  breakdown: Array<{
    priority: string;
    total: number;
    completed: number;
    pending: number;
    avgPoints: number;
    completionRate: number;
  }>;
  summary: {
    mostCommon: string;
    highestCompletion: string;
  };
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  streakDays: Array<{
    date: string;
    completed: number;
  }>;
  totalActiveDays: number;
}

export interface XPHistoryData {
  history: Array<{
    date: string;
    dailyXP: number;
    cumulativeXP: number;
  }>;
  summary: {
    totalXPEarned: number;
    avgDailyXP: number;
    maxDailyXP: number;
    bestDay: string | null;
    activeDays: number;
    totalDays: number;
  };
}

export const AnalyticsAPI = {
  getOverview: async (): Promise<AnalyticsOverview> => {
    const response = await apiClient.client.get('/analytics/overview');
    return response.data.data;
  },

  getProductivity: async (days: number = 30): Promise<ProductivityData> => {
    const response = await apiClient.client.get(`/analytics/productivity?days=${days}`);
    return response.data.data;
  },

  getPriorityBreakdown: async (): Promise<PriorityBreakdown> => {
    const response = await apiClient.client.get('/analytics/priority-breakdown');
    return response.data.data;
  },

  getStreaks: async (): Promise<StreakData> => {
    const response = await apiClient.client.get('/analytics/streaks');
    return response.data.data;
  },

  getXPHistory: async (days: number = 30): Promise<XPHistoryData> => {
    const response = await apiClient.client.get(`/analytics/xp-history?days=${days}`);
    return response.data.data;
  },
};

export default AnalyticsAPI;
