import { User, Role, EventData, Booth, AttendanceRecord, UrgentRecruit, AbsenceReport } from './types';

export const DUMMY_STAFF: User[] = [
  {
    id: 's1',
    code: 'EMP001',
    role: Role.STAFF,
    department: 'OPERATION',
    isLeader: true,
    name: '山田 太郎',
    nameKana: 'ヤマダ タロウ',
    nearestStations: ['渋谷駅', '新宿駅'],
    bankName: '三井住友銀行',
    branchName: '渋谷支店',
    branchCode: '012',
    accountType: '普通',
    accountNumber: '1234567',
    experience: ['レジ', '搬入搬出', 'ディレクター・リーダー経験'],
    hourlyRate: 1200,
    leaderAllowance: 1000,
    isProfileComplete: true,
    hasAgreedToTerms: false, // 動作確認のために未同意にしておく
  },
  {
    id: 's2',
    code: 'EMP002',
    role: Role.STAFF,
    department: 'FOOD_ABE',
    isLeader: false,
    name: '鈴木 花子',
    nameKana: 'スズキ ハナコ',
    nearestStations: ['池袋駅'],
    bankName: '三菱UFJ銀行',
    branchName: '新宿支店',
    branchCode: '034',
    accountType: '普通',
    accountNumber: '7654321',
    experience: ['受付', '誘導', 'レジ'],
    hourlyRate: 1300,
    leaderAllowance: 0,
    isProfileComplete: true,
    hasAgreedToTerms: true,
  },
  {
    id: 's3',
    code: 'EMP003',
    role: Role.STAFF,
    department: 'OPERATION',
    isLeader: false,
    name: '佐藤 次郎',
    nameKana: 'サトウ ジロウ',
    nearestStations: [],
    experience: [],
    hourlyRate: 1100,
    leaderAllowance: 0,
    isProfileComplete: false,
    hasAgreedToTerms: false,
  },
  {
    id: 's4',
    code: 'EMP004',
    role: Role.STAFF,
    department: 'OPERATION',
    isLeader: false,
    name: '田中 三郎',
    nameKana: 'タナカ サブロウ',
    nearestStations: ['横浜駅'],
    experience: ['搬入・搬出'],
    hourlyRate: 1150,
    leaderAllowance: 0,
    isProfileComplete: true,
    hasAgreedToTerms: true,
  }
];

export const EXPERIENCE_OPTIONS = [
  'イベントスタッフ(一般)',
  'レジ業務',
  '受付・インフォメーション',
  '誘導・警備',
  '搬入・搬出',
  'ディレクター・リーダー経験'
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

export const INITIAL_EVENTS: EventData[] = [
  {
    id: 'ev1',
    eventType: 'EVENT',
    name: 'オクトーバーフェストお台場',
    dates: ['2023-10-01', '2023-10-02', '2023-10-03'],
    endDate: '2023-10-03',
    setupDates: ['2023-09-30'],
    teardownDates: ['2023-10-04'],
    baseTimes: [
      { id: 'bt1', label: '早番', startTime: '10:00', endTime: '16:00' },
      { id: 'bt2', label: '遅番', startTime: '15:00', endTime: '22:00' },
      { id: 'bt3', label: '通し', startTime: '10:00', endTime: '22:00' },
    ],
    setupBaseTimes: [
      { id: 'sbt1', label: '搬入作業', startTime: '09:00', endTime: '18:00' }
    ],
    teardownBaseTimes: [
      { id: 'tbt1', label: '搬出作業', startTime: '08:00', endTime: '15:00' }
    ],
    booths: [
      { id: 'b1', category: '運営', name: '当日券', experienceRequired: true },
      { id: 'b2', category: '飲食', name: 'ビールテントA', experienceRequired: false },
    ],
    accessInfo: 'お台場シンボルプロムナード 台場駅方面',
    eventUrl: 'https://www.oktober-fest.jp/',
    manualText: 'ビールは泡が7:3になるように注いでください。身だしなみ規定を遵守すること。',
    additionalManuals: [
      { id: 'am1', title: '【追加】雨天時の対応について', content: '雨天時はテントのフラップを下げ、入口付近にマットを敷いてください。', date: '2023-10-01 08:00' }
    ],
    payday: '2023年11月15日',
    // スケジュールのサンプル
    schedules: [
      {
        date: '2023-10-01',
        gatherTime: '09:30',
        openTime: '11:00',
        closeTime: '21:00',
        stageEvents: [
          { time: '12:00', title: 'オープニングセレモニー' },
          { time: '15:00', title: 'ドイツ音楽バンド ライブ' },
          { time: '19:00', title: '夜の部 DJタイム' }
        ]
      },
      {
        date: '2023-10-02',
        gatherTime: '10:00',
        openTime: '11:00',
        closeTime: '21:00',
        stageEvents: [
          { time: '14:00', title: '大道芸パフォーマンス' },
          { time: '18:00', title: 'ドイツ音楽バンド ライブ' }
        ]
      }
    ],
    // チャットボットへの質問ログ（AIマニュアル改善用デモデータ）
    chatLogs: [
      "トイレはどこですか？",
      "喫煙所の場所を聞かれました",
      "ビールのサイズ違い（大や小）はありますか？",
      "雨が降ってきましたが、傘をさして飲食してもいいですか？",
      "再入場はできますか？",
      "一番近い駅の出口はどこですか？",
      "トイレの場所が知りたいです"
    ]
  },
  {
    id: 'ev2',
    eventType: 'EVENT',
    name: '屋台湾フェス',
    dates: ['2023-11-15', '2023-11-16'],
    endDate: '2023-11-16',
    baseTimes: [
      { id: 'bt1', label: '午前', startTime: '09:00', endTime: '14:00' },
      { id: 'bt2', label: '午後', startTime: '13:00', endTime: '20:00' },
    ],
    booths: [
      { id: 'b4', category: '飲食', name: '櫻井ブース(小籠包)', experienceRequired: true },
      { id: 'b5', category: '飲食', name: '安部ブース(タピオカ)', experienceRequired: false },
    ],
    accessInfo: '△△広場 特設会場',
    eventUrl: 'https://yataiwan-fes.jp/',
    manualText: '火器の取り扱いに注意してください。',
    payday: '2023年12月15日'
  }
];

export const DUMMY_ATTENDANCES: AttendanceRecord[] = [
  {
    id: 'att1',
    staffId: 's1',
    staffName: '山田 太郎',
    staffKana: 'ヤマダ タロウ',
    staffCode: 'EMP001',
    eventId: 'ev1',
    eventName: 'オクトーバーフェスト',
    date: '2023-10-01',
    scheduledStart: '10:00',
    scheduledEnd: '16:00',
    clockIn: '09:55',
    clockOut: '16:05',
    breakMinutes: 0,
    status: 'APPROVED'
  },
  {
    id: 'att2',
    staffId: 's1',
    staffName: '山田 太郎',
    staffKana: 'ヤマダ タロウ',
    staffCode: 'EMP001',
    eventId: 'ev1',
    eventName: 'オクトーバーフェスト',
    date: '2023-10-02',
    scheduledStart: '15:00',
    scheduledEnd: '22:00',
    clockIn: '15:00',
    clockOut: '22:30',
    breakMinutes: 45,
    status: 'SUBMITTED',
    requestNote: '撤収作業が長引いたため30分延長しました'
  },
  {
    id: 'att3',
    staffId: 's1',
    staffName: '山田 太郎',
    staffKana: 'ヤマダ タロウ',
    staffCode: 'EMP001',
    eventId: 'ev1',
    eventName: 'オクトーバーフェスト',
    date: '2023-10-03',
    scheduledStart: '10:00',
    scheduledEnd: '22:00',
    clockIn: null,
    clockOut: null,
    breakMinutes: 0,
    status: 'PENDING'
  },
  {
    id: 'att4',
    staffId: 's2',
    staffName: '鈴木 花子',
    staffKana: 'スズキ ハナコ',
    staffCode: 'EMP002',
    eventId: 'ev1',
    eventName: 'オクトーバーフェスト',
    date: '2023-10-03',
    scheduledStart: '10:00',
    scheduledEnd: '22:00',
    clockIn: null,
    clockOut: null,
    breakMinutes: 0,
    status: 'PENDING'
  }
];

export const DUMMY_URGENT: UrgentRecruit[] = [];
export const DUMMY_ABSENCES: AbsenceReport[] = [];