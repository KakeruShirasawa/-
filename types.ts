export enum Role {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF'
}

export type AdminType = 'ALL' | 'OPERATION' | 'FOOD';
export type Department = 'OPERATION' | 'FOOD_ABE' | 'FOOD_SAKURAI';

export interface User {
  id: string;
  code: string;
  role: Role;
  adminType?: AdminType;
  department?: Department; // 運営、飲食(安部)、飲食(櫻井)
  isLeader?: boolean;      // リーダー権限
  isSuperAdmin?: boolean;  // 新規: 特権管理者(アドミニストレータ)かどうか
  name: string;
  nameKana: string;
  postalCode?: string;
  address?: string;
  nearestStations?: string[]; // 最寄り駅(複数可)
  phone?: string;
  emergencyContact?: string;
  bankName?: string;
  branchName?: string;
  branchCode?: string;
  accountType?: string;
  accountNumber?: string;
  experience: string[];
  hourlyRate: number;
  leaderAllowance: number;
  transportFee?: number;   // 新規: 往復交通費
  occupation?: string;     // 新規: 職業区分 (学生、社会人など)
  schoolGrade?: string;    // 新規: 学年
  isProfileComplete?: boolean;
  hasAgreedToTerms?: boolean; // 規約への同意ステータス
  isApproved?: boolean; // 管理者承認ステータス
  email?: string; // ログイン用のメアド
  password?: string; // ログイン用のパスワード
  forcePasswordChange?: boolean; // 新規: 初回ログイン時にパスワード変更を強制するか
}

export interface BaseTime {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

export interface Booth {
  id: string;
  category: '運営' | '飲食' | '雑貨販売' | 'その他';
  name: string;
  experienceRequired: boolean;
}

export interface StageEvent {
  time: string;
  title: string;
}

export interface DailySchedule {
  date: string;
  gatherTime: string;
  openTime: string;
  lastEntryTime?: string; // 新規: 最終入場受付
  lastOrderTime?: string; // 新規: 飲食ラストオーダー
  closeTime: string;
  stageEvents: StageEvent[];
}

export interface AdditionalManual {
  id: string;
  title: string;
  content: string;
  date: string;
}

export interface EventData {
  id: string;
  eventType: 'EVENT' | 'OFFICE'; // イベントか事務所勤務か
  name: string;
  dates: string[]; // 開催日配列
  endDate?: string; // 終了日
  setupDates?: string[]; // 搬入日
  teardownDates?: string[]; // 搬出日
  baseTimes: BaseTime[]; // 本番用シフト
  setupBaseTimes?: BaseTime[]; // 搬入用シフト
  teardownBaseTimes?: BaseTime[]; // 搬出用シフト
  booths: Booth[];
  accessInfo?: string;
  nearestStation?: string; // 新規: 会場最寄り駅
  eventUrl?: string; // イベント公式HP URL
  manualText?: string;
  manualPdfName?: string;
  additionalManuals?: AdditionalManual[]; // 追加マニュアル
  mapImageUrl?: string; // 配置図・マップ画像URL
  schedules?: DailySchedule[]; // 1日の全体スケジュール
  payday?: string; // 給与振込日
  chatLogs?: string[]; // スタッフからのチャットボットへの質問ログ（改善分析用）
}

export interface ShiftRequirement {
  boothId: string;
  position: string;
  requiredCount: number;
  experienceRequired: boolean;
}

export interface ShiftAllocation {
  staffId: string;
  name: string;
  boothId: string;
  position: string;
  reason: string;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffCode: string;
  staffKana?: string;
  eventId: string;
  eventName: string;
  date: string;
  scheduledStart: string;
  scheduledEnd: string;
  clockIn: string | null;
  clockOut: string | null;
  breakMinutes: number;
  status: 'PENDING' | 'SUBMITTED' | 'APPROVED';
  requestNote?: string; // 修正依頼の理由など
}

export interface UrgentRecruit {
  id: string;
  eventId: string;
  eventName: string;
  date: string;
  message: string;
}

export interface AbsenceReport {
  id: string;
  staffId: string;
  staffName: string;
  type: 'LATE' | 'ABSENCE';
  reason: string;
  routeInfo: string;
  date: string;
  createdAt: string;
}

// 図面用ピンの型
export interface MapPinData {
  id: string;
  date: string; // どの日付のピンか
  x: number;
  y: number;
  boothId?: string; // 紐づくブース
  customName?: string; // カスタム名称(控室など)
  requiredCount: number;
  allocatedStaff: { id: string; name: string }[];
}

// タイムスケジュール(休憩回し表)の型
export interface TimeScheduleTask {
  time: string;
  task: string;
  isBreak: boolean;
}

export interface TimeScheduleRow {
  position: string;
  staffName?: string;
  tasks: TimeScheduleTask[];
}
