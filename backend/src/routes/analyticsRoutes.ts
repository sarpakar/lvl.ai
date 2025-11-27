import { Router, Response, NextFunction } from 'express';
import { query, validationResult } from 'express-validator';
import Task, { TaskStatus, TaskPriority } from '@/models/Task';
import User from '@/models/User';
import authenticate, { AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Helper function to get date string from ISO date
function getDateString(date: Date): string {
  return date.toISOString().substring(0, 10);
}

// @route   GET /api/analytics/overview
// @desc    Get comprehensive analytics overview
// @access  Private
router.get('/overview', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const allTasks = await Task.find({ userId });

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.status === TaskStatus.COMPLETED).length;
    const pendingTasks = allTasks.filter(t => t.status === TaskStatus.PENDING).length;
    const inProgressTasks = allTasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length;
    const cancelledTasks = allTasks.filter(t => t.status === TaskStatus.CANCELLED).length;

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const totalXPEarned = allTasks
      .filter(t => t.status === TaskStatus.COMPLETED)
      .reduce((sum, t) => sum + t.points, 0);

    const now = new Date();
    const overdueTasks = allTasks.filter(t =>
      t.dueDate && t.dueDate < now && t.status !== TaskStatus.COMPLETED && t.status !== TaskStatus.CANCELLED
    ).length;

    const xpForNextLevel = user.level * 100;
    const xpProgress = Math.round((user.xp / xpForNextLevel) * 100);

    res.status(200).json({
      success: true,
      data: {
        user: {
          level: user.level,
          xp: user.xp,
          xpForNextLevel,
          xpProgress,
          totalTasksCompleted: user.totalTasksCompleted
        },
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          pending: pendingTasks,
          inProgress: inProgressTasks,
          cancelled: cancelledTasks,
          overdue: overdueTasks,
          completionRate
        },
        xp: {
          totalEarned: totalXPEarned,
          currentLevel: user.level,
          currentXP: user.xp
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/productivity
// @desc    Get productivity trends over time
// @access  Private
router.get('/productivity', authenticate, [
  query('days').optional().isInt({ min: 7, max: 365 }).withMessage('Days must be between 7 and 365')
], async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const userId = req.user!._id;
    const daysParam = req.query['days'];
    const days = typeof daysParam === 'string' ? parseInt(daysParam) : 30;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const tasks = await Task.find({
      userId,
      createdAt: { $gte: startDate }
    });

    const dailyData = new Map<string, { created: number; completed: number; xpEarned: number }>();

    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateKey = getDateString(date);
      dailyData.set(dateKey, { created: 0, completed: 0, xpEarned: 0 });
    }

    tasks.forEach(task => {
      const createdDate = getDateString(task.createdAt);
      const dayData = dailyData.get(createdDate);
      if (dayData) {
        dayData.created++;
      }

      if (task.status === TaskStatus.COMPLETED && task.completedAt) {
        const completedDate = getDateString(task.completedAt);
        const completedDayData = dailyData.get(completedDate);
        if (completedDayData) {
          completedDayData.completed++;
          completedDayData.xpEarned += task.points;
        }
      }
    });

    const productivityTrend = Array.from(dailyData.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const weeklyAverages = {
      tasksCreated: Math.round(tasks.length / (days / 7)),
      tasksCompleted: Math.round(tasks.filter(t => t.status === TaskStatus.COMPLETED).length / (days / 7)),
      xpEarned: Math.round(tasks.filter(t => t.status === TaskStatus.COMPLETED).reduce((sum, t) => sum + t.points, 0) / (days / 7))
    };

    res.status(200).json({
      success: true,
      data: {
        period: { days, startDate: startDate.toISOString(), endDate: new Date().toISOString() },
        dailyTrend: productivityTrend,
        weeklyAverages,
        summary: {
          totalCreated: tasks.length,
          totalCompleted: tasks.filter(t => t.status === TaskStatus.COMPLETED).length,
          totalXPEarned: tasks.filter(t => t.status === TaskStatus.COMPLETED).reduce((sum, t) => sum + t.points, 0)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/priority-breakdown
// @desc    Get task breakdown by priority
// @access  Private
router.get('/priority-breakdown', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;
    const tasks = await Task.find({ userId });

    const priorityBreakdown = new Map<TaskPriority, { total: number; completed: number; pending: number; avgPoints: number }>([
      [TaskPriority.LOW, { total: 0, completed: 0, pending: 0, avgPoints: 0 }],
      [TaskPriority.MEDIUM, { total: 0, completed: 0, pending: 0, avgPoints: 0 }],
      [TaskPriority.HIGH, { total: 0, completed: 0, pending: 0, avgPoints: 0 }],
      [TaskPriority.URGENT, { total: 0, completed: 0, pending: 0, avgPoints: 0 }]
    ]);

    const priorityPoints = new Map<TaskPriority, number[]>([
      [TaskPriority.LOW, []],
      [TaskPriority.MEDIUM, []],
      [TaskPriority.HIGH, []],
      [TaskPriority.URGENT, []]
    ]);

    tasks.forEach(task => {
      const priority = task.priority as TaskPriority;
      const breakdown = priorityBreakdown.get(priority);
      const points = priorityPoints.get(priority);

      if (breakdown && points) {
        breakdown.total++;
        points.push(task.points);

        if (task.status === TaskStatus.COMPLETED) {
          breakdown.completed++;
        } else if (task.status === TaskStatus.PENDING || task.status === TaskStatus.IN_PROGRESS) {
          breakdown.pending++;
        }
      }
    });

    priorityBreakdown.forEach((breakdown, priority) => {
      const points = priorityPoints.get(priority);
      if (points && points.length > 0) {
        breakdown.avgPoints = Math.round(points.reduce((a, b) => a + b, 0) / points.length);
      }
    });

    const breakdownArray = Array.from(priorityBreakdown.entries()).map(([priority, data]) => ({
      priority,
      ...data,
      completionRate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0
    }));

    const filteredWithTasks = breakdownArray.filter(p => p.total > 0);
    const mostCommon = breakdownArray.reduce((a, b) => a.total > b.total ? a : b);
    const highestCompletion = filteredWithTasks.length > 0
      ? filteredWithTasks.reduce((a, b) => a.completionRate > b.completionRate ? a : b)
      : null;

    res.status(200).json({
      success: true,
      data: {
        breakdown: breakdownArray,
        summary: {
          mostCommon: mostCommon.priority,
          highestCompletion: highestCompletion?.priority || 'none'
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/streaks
// @desc    Get streak data
// @access  Private
router.get('/streaks', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;

    const completedTasks = await Task.find({
      userId,
      status: TaskStatus.COMPLETED,
      completedAt: { $exists: true }
    }).sort({ completedAt: -1 });

    if (completedTasks.length === 0) {
      res.status(200).json({
        success: true,
        data: {
          currentStreak: 0,
          longestStreak: 0,
          lastActiveDate: null,
          streakDays: [],
          totalActiveDays: 0
        }
      });
      return;
    }

    const completionDates = new Set<string>();
    completedTasks.forEach(task => {
      if (task.completedAt) {
        completionDates.add(getDateString(task.completedAt));
      }
    });

    const sortedDates = Array.from(completionDates).sort().reverse();
    const firstDate = sortedDates[0];
    const mostRecentDate: string | null = firstDate !== undefined ? firstDate : null;

    let currentStreak = 0;
    const today = getDateString(new Date());
    const yesterday = getDateString(new Date(Date.now() - 86400000));

    if (mostRecentDate && (mostRecentDate === today || mostRecentDate === yesterday)) {
      const checkDate = new Date(mostRecentDate === today ? Date.now() : Date.now() - 86400000);

      for (const dateStr of sortedDates) {
        const expectedDate = getDateString(checkDate);
        if (dateStr === expectedDate) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    let longestStreak = 1;
    let tempStreak = 1;
    const ascDates = [...sortedDates].reverse();

    for (let i = 1; i < ascDates.length; i++) {
      const prevDateStr = ascDates[i - 1];
      const currDateStr = ascDates[i];
      if (prevDateStr && currDateStr) {
        const prevDate = new Date(prevDateStr);
        const currDate = new Date(currDateStr);
        const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / 86400000);

        if (diffDays === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    const last30Days: Array<{ date: string; completed: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = getDateString(date);
      const completed = completedTasks.filter(t =>
        t.completedAt && getDateString(t.completedAt) === dateStr
      ).length;
      last30Days.push({ date: dateStr, completed });
    }

    res.status(200).json({
      success: true,
      data: {
        currentStreak,
        longestStreak,
        lastActiveDate: mostRecentDate,
        streakDays: last30Days,
        totalActiveDays: completionDates.size
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/tags
// @desc    Get task analytics by tags
// @access  Private
router.get('/tags', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;
    const tasks = await Task.find({ userId });

    const tagStats = new Map<string, { count: number; completed: number; xpEarned: number }>();

    tasks.forEach(task => {
      task.tags.forEach(tag => {
        let stats = tagStats.get(tag);
        if (!stats) {
          stats = { count: 0, completed: 0, xpEarned: 0 };
          tagStats.set(tag, stats);
        }
        stats.count++;
        if (task.status === TaskStatus.COMPLETED) {
          stats.completed++;
          stats.xpEarned += task.points;
        }
      });
    });

    const tagBreakdown = Array.from(tagStats.entries())
      .map(([tag, stats]) => ({
        tag,
        ...stats,
        completionRate: stats.count > 0 ? Math.round((stats.completed / stats.count) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);

    const productiveTagCandidates = tagBreakdown.filter(t => t.count >= 3);
    let mostProductiveTag: string | null = null;
    if (productiveTagCandidates.length > 0) {
      const sorted = productiveTagCandidates.sort((a, b) => b.completionRate - a.completionRate);
      mostProductiveTag = sorted[0]?.tag ?? null;
    }

    res.status(200).json({
      success: true,
      data: {
        tags: tagBreakdown,
        totalUniqueTags: tagBreakdown.length,
        mostUsedTag: tagBreakdown.length > 0 ? (tagBreakdown[0]?.tag ?? null) : null,
        mostProductiveTag
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/xp-history
// @desc    Get XP earning history
// @access  Private
router.get('/xp-history', authenticate, [
  query('days').optional().isInt({ min: 7, max: 90 }).withMessage('Days must be between 7 and 90')
], async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const userId = req.user!._id;
    const daysParam = req.query['days'];
    const days = typeof daysParam === 'string' ? parseInt(daysParam) : 30;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const completedTasks = await Task.find({
      userId,
      status: TaskStatus.COMPLETED,
      completedAt: { $gte: startDate }
    }).sort({ completedAt: 1 });

    const dailyXP = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      dailyXP.set(getDateString(date), 0);
    }

    completedTasks.forEach(task => {
      if (task.completedAt) {
        const dateKey = getDateString(task.completedAt);
        const currentXP = dailyXP.get(dateKey);
        if (currentXP !== undefined) {
          dailyXP.set(dateKey, currentXP + task.points);
        }
      }
    });

    let cumulative = 0;
    const xpHistory = Array.from(dailyXP.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, xp]) => {
        cumulative += xp;
        return { date, dailyXP: xp, cumulativeXP: cumulative };
      });

    const dailyValues = Array.from(dailyXP.values());
    const avgDailyXP = dailyValues.length > 0
      ? Math.round(dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length)
      : 0;
    const maxDailyXP = dailyValues.length > 0 ? Math.max(...dailyValues) : 0;

    let bestDay: string | null = null;
    dailyXP.forEach((xp, date) => {
      if (xp === maxDailyXP && maxDailyXP > 0) {
        bestDay = date;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        history: xpHistory,
        summary: {
          totalXPEarned: cumulative,
          avgDailyXP,
          maxDailyXP,
          bestDay,
          activeDays: dailyValues.filter(v => v > 0).length,
          totalDays: days
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
