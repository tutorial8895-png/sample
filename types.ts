
export interface UserData {
  weight: number;
  activityLevel: string;
  climate: string;
  goal: string;
}

export interface ScheduleItem {
  time: string;
  amount: number;
  message: string;
}

export interface HydrationPlan {
  dailyTargetMl: number;
  schedule: ScheduleItem[];
  proTips: string[];
}

export interface LogEntry {
  id: string;
  timestamp: number;
  amountMl: number;
}
