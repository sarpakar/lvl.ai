'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import ClientGuard from '@/components/ClientGuard';
import { useAuth } from '@/contexts/AuthContext';
import AnalyticsAPI, {
  AnalyticsOverview,
  ProductivityData,
  PriorityBreakdown,
  StreakData,
  XPHistoryData
} from '@/lib/api/analytics';
import {
  ChartBarIcon,
  FireIcon,
  TrophyIcon,
  ArrowTrendingUpIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  SparklesIcon,
  BoltIcon
} from '@heroicons/react/24/outline';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [productivity, setProductivity] = useState<ProductivityData | null>(null);
  const [priorityBreakdown, setPriorityBreakdown] = useState<PriorityBreakdown | null>(null);
  const [streaks, setStreaks] = useState<StreakData | null>(null);
  const [xpHistory, setXPHistory] = useState<XPHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        const [overviewData, productivityData, priorityData, streakData, xpData] = await Promise.all([
          AnalyticsAPI.getOverview(),
          AnalyticsAPI.getProductivity(selectedPeriod),
          AnalyticsAPI.getPriorityBreakdown(),
          AnalyticsAPI.getStreaks(),
          AnalyticsAPI.getXPHistory(selectedPeriod)
        ]);

        setOverview(overviewData);
        setProductivity(productivityData);
        setPriorityBreakdown(priorityData);
        setStreaks(streakData);
        setXPHistory(xpData);
      } catch (err) {
        console.error('Error fetching analytics:', err);
        setError('Failed to load analytics data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [selectedPeriod]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'default';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <ClientGuard>
        <Sidebar>
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading analytics...</p>
            </div>
          </div>
        </Sidebar>
      </ClientGuard>
    );
  }

  if (error) {
    return (
      <ClientGuard>
        <Sidebar>
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center">
              <ExclamationTriangleIcon className="h-12 w-12 text-destructive mx-auto mb-4" />
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>Retry</Button>
            </div>
          </div>
        </Sidebar>
      </ClientGuard>
    );
  }

  return (
    <ClientGuard>
      <Sidebar>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <ChartBarIcon className="h-8 w-8" />
                Analytics Dashboard
              </h1>
              <p className="text-muted-foreground">
                Track your productivity and progress over time
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedPeriod === 7 ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod(7)}
              >
                7 Days
              </Button>
              <Button
                variant={selectedPeriod === 30 ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod(30)}
              >
                30 Days
              </Button>
              <Button
                variant={selectedPeriod === 90 ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod(90)}
              >
                90 Days
              </Button>
            </div>
          </div>

          {/* Level & XP Card */}
          {overview && (
            <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
                      <TrophyIcon className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Current Level</p>
                      <p className="text-4xl font-bold text-foreground">Level {overview.user.level}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">XP Progress</p>
                    <p className="text-2xl font-bold text-foreground">
                      {overview.user.xp} / {overview.user.xpForNextLevel} XP
                    </p>
                    <div className="w-48 bg-secondary rounded-full h-3 mt-2">
                      <div
                        className="bg-primary h-3 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(overview.user.xpProgress, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats Grid */}
          {overview && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <CheckCircleIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Tasks</p>
                      <p className="text-2xl font-bold">{overview.tasks.total}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <CheckCircleIcon className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-2xl font-bold">{overview.tasks.completed}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                      <ClockIcon className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">In Progress</p>
                      <p className="text-2xl font-bold">{overview.tasks.inProgress}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center">
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Overdue</p>
                      <p className="text-2xl font-bold">{overview.tasks.overdue}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Completion Rate */}
            {overview && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ArrowTrendingUpIcon className="h-5 w-5" />
                    Completion Rate
                  </CardTitle>
                  <CardDescription>Your task completion percentage</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center py-8">
                    <div className="relative">
                      <svg className="w-32 h-32 transform -rotate-90">
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="none"
                          className="text-secondary"
                        />
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="none"
                          strokeDasharray={2 * Math.PI * 56}
                          strokeDashoffset={2 * Math.PI * 56 * (1 - overview.tasks.completionRate / 100)}
                          className="text-primary transition-all duration-500"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-bold">{overview.tasks.completionRate}%</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-center text-sm text-muted-foreground">
                    {overview.tasks.completed} of {overview.tasks.total} tasks completed
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Streaks */}
            {streaks && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FireIcon className="h-5 w-5 text-orange-500" />
                    Streaks
                  </CardTitle>
                  <CardDescription>Your daily completion streaks</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <p className="text-4xl font-bold text-orange-600">{streaks.currentStreak}</p>
                      <p className="text-sm text-muted-foreground">Current Streak</p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <p className="text-4xl font-bold text-purple-600">{streaks.longestStreak}</p>
                      <p className="text-sm text-muted-foreground">Longest Streak</p>
                    </div>
                  </div>
                  <div className="text-center text-sm text-muted-foreground">
                    {streaks.totalActiveDays} active days total
                    {streaks.lastActiveDate && (
                      <> | Last active: {new Date(streaks.lastActiveDate).toLocaleDateString()}</>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Priority Breakdown */}
          {priorityBreakdown && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SparklesIcon className="h-5 w-5" />
                  Task Priority Breakdown
                </CardTitle>
                <CardDescription>Distribution of tasks by priority level</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {priorityBreakdown.breakdown.map((item) => (
                    <div key={item.priority} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant={getPriorityBadge(item.priority) as 'default' | 'secondary' | 'success' | 'warning' | 'error'}>
                          {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
                        </Badge>
                        <span className="text-2xl font-bold">{item.total}</span>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>Completed: {item.completed}</p>
                        <p>Pending: {item.pending}</p>
                        <p>Rate: {item.completionRate}%</p>
                      </div>
                      <div className="mt-2 w-full bg-secondary rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${getPriorityColor(item.priority)}`}
                          style={{ width: `${item.completionRate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* XP History */}
          {xpHistory && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BoltIcon className="h-5 w-5 text-yellow-500" />
                  XP Earning History
                </CardTitle>
                <CardDescription>Your XP progress over the last {selectedPeriod} days</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-3 bg-yellow-50 rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">{xpHistory.summary.totalXPEarned}</p>
                    <p className="text-xs text-muted-foreground">Total XP Earned</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{xpHistory.summary.avgDailyXP}</p>
                    <p className="text-xs text-muted-foreground">Avg Daily XP</p>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{xpHistory.summary.maxDailyXP}</p>
                    <p className="text-xs text-muted-foreground">Best Day XP</p>
                  </div>
                  <div className="text-center p-3 bg-purple-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{xpHistory.summary.activeDays}</p>
                    <p className="text-xs text-muted-foreground">Active Days</p>
                  </div>
                </div>

                {/* Simple XP Chart */}
                <div className="h-32 flex items-end gap-1">
                  {xpHistory.history.slice(-30).map((day, index) => {
                    const maxXP = Math.max(...xpHistory.history.map(d => d.dailyXP), 1);
                    const height = (day.dailyXP / maxXP) * 100;
                    return (
                      <div
                        key={day.date}
                        className="flex-1 bg-primary/20 hover:bg-primary/40 transition-colors rounded-t"
                        style={{ height: `${Math.max(height, 4)}%` }}
                        title={`${day.date}: ${day.dailyXP} XP`}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-2">
                  <span>{xpHistory.history[0]?.date || ''}</span>
                  <span>{xpHistory.history[xpHistory.history.length - 1]?.date || ''}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Productivity Summary */}
          {productivity && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDaysIcon className="h-5 w-5" />
                  Productivity Summary
                </CardTitle>
                <CardDescription>Your weekly averages for the selected period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                    <p className="text-4xl font-bold text-blue-600">{productivity.weeklyAverages.tasksCreated}</p>
                    <p className="text-sm text-muted-foreground">Tasks Created / Week</p>
                  </div>
                  <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-lg">
                    <p className="text-4xl font-bold text-green-600">{productivity.weeklyAverages.tasksCompleted}</p>
                    <p className="text-sm text-muted-foreground">Tasks Completed / Week</p>
                  </div>
                  <div className="text-center p-6 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg">
                    <p className="text-4xl font-bold text-yellow-600">{productivity.weeklyAverages.xpEarned}</p>
                    <p className="text-sm text-muted-foreground">XP Earned / Week</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </Sidebar>
    </ClientGuard>
  );
}
