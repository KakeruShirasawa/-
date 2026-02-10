import { User, Role, EventData, Booth, AttendanceRecord, UrgentRecruit, AbsenceReport } from './types';

// システム初期の特権管理者(アドミニストレータ)
export const INITIAL_ADMIN: User = {
  id: 'a1',
  code: 'ADMIN001',
  role: Role.ADMIN,
  adminType: 'ALL',
  isSuperAdmin: true,
  name: '白澤',
  nameKana: 'シラサワ',
  experience: [],
  hourlyRate: 0,
  leaderAllowance: 0,
  email: 'kshirasawa@bf-c.co.jp',
  password: 'BFC0778bfc0778',
  isApproved: true,
  isProfileComplete: true,
};

// 管理者テスト用（メールアドレスを変更して退避）
export const TEST_ADMIN: User = {
  id: 'a_test_1',
  code: 'ADM_TEST',
  role: Role.ADMIN,
  adminType: 'ALL',
  isSuperAdmin: true,
  name: '白沢 翔(管理者)',
  nameKana: 'シラサワ カケル',
  experience: [],
  hourlyRate: 0,
  leaderAllowance: 0,
  email: 'admin_23kakeru@gmail.com',
  password: 'Ys89602896',
  isApproved: true,
  isProfileComplete: true,
};

// 既に登録されているスタッフ（テスト用スタッフも含む）
export const PRE_REGISTERED_STAFF: User[] = [
  {
    id: 's_pre1',
    code: 'BFC0001',
    role: Role.STAFF,
    department: 'OPERATION',
    name: '既存 太郎 (デモ)',
    nameKana: 'キゾン タロウ',
    email: 'demo1@example.com',
    phone: '090-1111-2222',
    password: '2222',
    forcePasswordChange: true,
    isApproved: true,
    hasAgreedToTerms: true,
    isProfileComplete: true,
    experience: ['イベントスタッフ'],
    hourlyRate: 1100,
    leaderAllowance: 0,
  },
  {
    id: 's_test_staff',
    code: 'BFC_TEST',
    role: Role.STAFF,
    department: 'OPERATION',
    name: '白沢 翔(アルバイト）',
    nameKana: 'シラサワ カケル',
    email: '23kakeru@gmail.com', // 指定のメールアドレス
    phone: '090-9999-9999',
    password: 'Ys89602896',      // 指定のパスワード
    forcePasswordChange: false,
    isApproved: true,
    hasAgreedToTerms: true,
    isProfileComplete: true,
    experience: ['イベントディレクター/リーダー業務'],
    hourlyRate: 1500,
    leaderAllowance: 0,
    isLeader: false,
  }
];

export const DUMMY_STAFF: User[] = [];

export const EXPERIENCE_OPTIONS = [
  'イベントスタッフ',
  'イベントディレクター/リーダー業務',
  '販売',
  '飲食店・調理',
  'レジ業務（iPad）',
  'レジ業務（その他）',
  '受付',
  '搬入・撤去'
];

export const BANK_OPTIONS = [
  '三菱UFJ銀行',
  '三井住友銀行',
  'みずほ銀行',
  'りそな銀行',
  'ゆうちょ銀行',
  '楽天銀行',
  'PayPay銀行',
  'その他'
];

export const OPERATION_TEMPLATE: Partial<Booth>[] = [
  { category: '運営', name: '事前予約チケット', experienceRequired: false },
  { category: '運営', name: '当日券', experienceRequired: true },
  { category: '運営', name: 'カップ渡し', experienceRequired: false },
  { category: '運営', name: '場内', experienceRequired: false },
  { category: '運営', name: '再入場口', experienceRequired: false },
  { category: '運営', name: 'インフォメーション', experienceRequired: true },
  { category: '運営', name: 'ゲームコーナー', experienceRequired: true },
  { category: 'その他', name: 'スタッフ控室', experienceRequired: false },
];

export const FOOD_TEMPLATE: Partial<Booth>[] = [
  { category: '飲食', name: 'ドリンクブース', experienceRequired: false },
  { category: '飲食', name: 'フードブースA', experienceRequired: true },
  { category: '飲食', name: 'フードブースB', experienceRequired: true },
];

const todayStr = new Date().toISOString().split('T')[0];
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowStr = tomorrow.toISOString().split('T')[0];

export const INITIAL_EVENTS: EventData[] = [
  {
    id: 'ev_demo_1',
    eventType: 'EVENT',
    name: '【デモ】東京フェスティバル',
    dates: [todayStr, tomorrowStr],
    baseTimes: [
      { id: 'bt_1', label: '通し', startTime: '09:00', endTime: '21:00' },
      { id: 'bt_2', label: '早番', startTime: '09:00', endTime: '15:00' }
    ],
    booths: [
      { id: 'b_1', category: '運営', name: '受付', experienceRequired: false },
      { id: 'b_2', category: '飲食', name: 'ドリンク', experienceRequired: false }
    ],
    accessInfo: '代々木公園 イベント広場\nJR原宿駅から徒歩5分',
    schedules: [
      {
        date: todayStr,
        gatherTime: '08:30',
        openTime: '10:00',
        closeTime: '20:00',
        stageEvents: []
      }
    ],
    manualText: '【基本ルール】\n・挨拶は元気よく行いましょう。\n・貴重品は各自で管理してください。',
    chatLogs: []
  }
];

export const DUMMY_ATTENDANCES: AttendanceRecord[] = [
  {
    id: 'att_demo_1',
    staffId: 's_pre1',
    staffName: '既存 太郎 (デモ)',
    staffCode: 'BFC0001',
    staffKana: 'キゾン タロウ',
    eventId: 'ev_demo_1',
    eventName: '【デモ】東京フェスティバル',
    date: todayStr,
    scheduledStart: '09:00',
    scheduledEnd: '21:00',
    clockIn: null,
    clockOut: null,
    breakMinutes: 60,
    status: 'PENDING'
  }
];
export const DUMMY_URGENT: UrgentRecruit[] = [];
export const DUMMY_ABSENCES: AbsenceReport[] = [];
