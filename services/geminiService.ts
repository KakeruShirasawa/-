import { GoogleGenAI, Type } from "@google/genai";
import { User, ShiftRequirement, ShiftAllocation, TimeScheduleRow } from '../types';

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function validateProfile(profileData: any): Promise<{ isValid: boolean, errors: { field: string, message: string }[] }> {
  try {
    const ai = getAI();
    const prompt = `以下のアルバイトスタッフのプロフィール情報を厳密にチェックし、間違えや不自然な点があれば指摘してください。
特に以下の点を厳密に確認し、1つでも違反がある場合は必ず isValid を false にしてください：
1. フリガナ(nameKana)に漢字が含まれていないか（含まれている場合はエラー）
2. 銀行名(bankName)が実在する日本の銀行として不自然でないか。「あああ」やデタラメな文字列、存在しない銀行名はエラー。
3. 支店名(branchName)が実在する日本の支店名として不自然でないか。「あああ」やデタラメな文字列はエラー。
4. 支店番号(branchCode)が数字3桁であるか（3桁以外はエラー）
5. 口座番号(accountNumber)が7桁の数字であるか（7桁以外はエラー）
6. 電話番号(phone)の桁数やフォーマットが日本のものとして適切か

【重要】
住所と銀行の支店名が地理的に離れていても、会社指定口座などで作成する場合があるため、地理的な不一致は絶対にエラーとして指摘しないでください。
しかし、銀行名、支店名、支店番号のいずれかに明らかなデタラメ・不正な値が入力されている場合は必ず isValid: false とし、errors に具体的な指摘を含めてください。

データ:
${JSON.stringify(profileData)}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN },
            errors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  field: { type: Type.STRING, description: "エラーのあるプロパティ名 (例: nameKana, branchCode, accountNumber)" },
                  message: { type: Type.STRING, description: "エラーの理由" }
                }
              }
            }
          },
          required: ['isValid', 'errors']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return { isValid: true, errors: [] };
  } catch (err) {
    console.error("AI Validation Error:", err);
    return { isValid: true, errors: [] };
  }
}

export async function generateShiftAllocation(
  staff: User[], 
  requirements: ShiftRequirement[],
  pastAllocations?: any[]
): Promise<ShiftAllocation[]> {
  try {
    const ai = getAI();
    const prompt = `イベントアルバイトのシフト・ブース配置割り当てを自動生成してください。
以下の要件とスタッフのスキル情報を元に、適切な配置を行なってください。

ブースごとの要件（各ブースに必要な人数や経験必須フラグ）: 
${JSON.stringify(requirements)}

スタッフリスト（各スタッフの経験スキル）: 
${JSON.stringify(staff)}

過去の実績データ（前日までの配置実績・参考）:
${pastAllocations && pastAllocations.length > 0 ? JSON.stringify(pastAllocations) : 'なし'}

ルール：
- 要件の requiredCount を満たすようにスタッフを割り当ててください。
- experienceRequired が true のブース(position)には、必ずその分野の経験があるスタッフを割り当ててください。
- 各スタッフは1つのブース(position)にしかつけません。
- 過去の実績データがある場合、同じスタッフが毎日同じポジションにならないようにローテーションさせるか、あるいは熟練度を上げるためにあえて同じポジションにするなど、AIとして最適と考える考慮を行い、その理由を reason に必ず含めてください。
- 全員を割り当てる必要はありません。
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              staffId: { type: Type.STRING },
              name: { type: Type.STRING },
              position: { type: Type.STRING, description: "ブース名" },
              reason: { type: Type.STRING, description: "なぜこのスタッフをこのブースに割り当てたのかの理由。過去の実績を考慮した場合はそれも明記。" }
            },
            required: ['staffId', 'name', 'position', 'reason']
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (err) {
    console.error("AI Shift Generation Error:", err);
    return [];
  }
}

export async function generateAccessInfo(locationName: string): Promise<string> {
  try {
    const ai = getAI();
    const prompt = `「${locationName}」というイベント会場への、最寄り駅からの一般的なアクセス方法（徒歩分数や目印など）を簡潔に1〜2文で生成してください。`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || '';
  } catch (err) {
    console.error("AI Access Info Generation Error:", err);
    return 'アクセス情報を取得できませんでした。';
  }
}

// サンプルデータ形式のCSVからステージスケジュールを解析する関数
export function parseStageScheduleFromCSV(csvText: string): Record<string, {time: string, title: string}[]> | null {
  try {
    const lines = csvText.split(/\r?\n/).map(l => l.trim());
    if (lines.length < 4) return null; // 行数が足りない
    
    // 2行目に時間が入っている前提 (例: ,12:30,15:00,16:40...)
    const times = lines[1].split(',');
    
    const schedulesByDate: Record<string, {time: string, title: string}[]> = {};
    
    // 4行目以降がデータ行 (例: 2月10日(火),,,オアの歌唱,キルヒ...)
    for (let i = 3; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (!cols[0]) continue;
      
      const dateStr = cols[0].trim(); // "2月10日(火)" など
      const events = [];
      
      for (let j = 1; j < cols.length; j++) {
        if (cols[j] && cols[j].trim() && times[j] && times[j].trim()) {
          events.push({ 
            time: times[j].trim(), 
            title: cols[j].trim() 
          });
        }
      }
      if (events.length > 0) {
        // 時刻順にソートしておく
        events.sort((a, b) => a.time.localeCompare(b.time));
        schedulesByDate[dateStr] = events;
      }
    }
    return Object.keys(schedulesByDate).length > 0 ? schedulesByDate : null;
  } catch (err) {
    console.error("CSV Parse Error:", err);
    return null;
  }
}

// Excelパースモック(CSVパースにフォールバック)
export async function parseScheduleFromExcel(base64Data: string, rawText?: string): Promise<any> {
  if (rawText) {
    const parsed = parseStageScheduleFromCSV(rawText);
    if (parsed) return parsed;
  }
  
  // フォールバック用のダミーデータ
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { time: '12:00', title: 'オープニング・ゲスト挨拶' },
        { time: '14:30', title: 'スペシャルバンドライブ①' },
        { time: '17:00', title: 'スペシャルバンドライブ②' },
        { time: '19:30', title: 'フィナーレ・抽選会' }
      ]);
    }, 1000);
  });
}

// タイムスケジュール表（15分刻み・休憩回し）をAIで自動生成する関数
export async function generateTimeSchedule(
  allocatedPins: any[],
  openTime: string,
  closeTime: string
): Promise<TimeScheduleRow[]> {
  try {
    const ai = getAI();
    const prompt = `イベントアルバイトの1日のタイムスケジュール（休憩回し表）を自動作成してください。
開始時刻: ${openTime}、終了時刻: ${closeTime}です。
15分刻みで、各ポジション（またはスタッフ）ごとのスケジュールを作成してください。

以下の配置データを元に作成してください。
${JSON.stringify(allocatedPins)}

要件：
- 15分刻みのタイムラインを作成し、各時間に「業務内容（例：当日券販売、場内清掃など）」または「休憩」を割り当ててください。
- 休憩の場合は isBreak を true にしてください。交代で休憩が回るように（ブースが無人にならないように）配慮してください。
- 1人あたり、1日に合計60分以上の休憩が取れるようにしてください（細かく分けてもまとめてでも可）。
- 戻り値は以下のJSONスキーマに厳密に従ってください。

JSONスキーマ:
[
  {
    "position": "ブースまたは役割名",
    "staffName": "担当スタッフ名 (複数いる場合は1人ずつ行を分ける)",
    "tasks": [
      { "time": "10:00", "task": "オープン準備", "isBreak": false },
      { "time": "10:15", "task": "当日券販売", "isBreak": false },
      { "time": "12:00", "task": "休憩", "isBreak": true }
    ]
  }
]
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              position: { type: Type.STRING },
              staffName: { type: Type.STRING },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time: { type: Type.STRING },
                    task: { type: Type.STRING },
                    isBreak: { type: Type.BOOLEAN }
                  },
                  required: ['time', 'task', 'isBreak']
                }
              }
            },
            required: ['position', 'tasks']
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (err) {
    console.error("AI TimeSchedule Generation Error:", err);
    return [];
  }
}

// マニュアルチャットボット（お客様質問対応アシスタント）
export async function askManualBot(question: string, manualText: string, additionalManuals: any[]): Promise<string> {
  try {
    const ai = getAI();
    const addText = additionalManuals ? additionalManuals.map(m => `【${m.title}】\n${m.content}`).join('\n\n') : '';
    const prompt = `
あなたはイベントのアルバイトスタッフ向けのアシスタントボットです。
以下のマニュアル内容に基づいて、スタッフがお客様から受けた質問に対して、どう案内すべきか優しく、簡潔に答えてください。
マニュアルに記載がない場合は「マニュアルに記載がないため、お近くのリーダーや社員にご確認ください。」と答えてください。

【基本マニュアル】
${manualText}

【追加マニュアル・注意事項】
${addText}

【お客様からの質問（スタッフが入力）】
${question}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || '回答を生成できませんでした。';
  } catch (err) {
    console.error("AI Chatbot Error:", err);
    return 'エラーが発生しました。時間をおいて再度お試しください。';
  }
}

// スタッフの質問ログからマニュアル改善案を作成する関数
export async function generateManualImprovement(manualText: string, additionalManuals: any[], chatLogs: string[]): Promise<string> {
  try {
    const ai = getAI();
    const addText = additionalManuals ? additionalManuals.map(m => `【${m.title}】\n${m.content}`).join('\n\n') : '';
    const prompt = `
あなたはイベント運営の改善を行うコンサルタントAIです。
以下の現在のマニュアルと、イベント中にスタッフがお客様からよく聞かれた質問（AIボットへの質問ログ）を分析し、
マニュアルに不足している情報や、次回のイベントに向けて追加すべき「改善・追加マニュアル」の文章を作成してください。

【現在の基本マニュアル】
${manualText}

【現在の追加マニュアル】
${addText}

【スタッフからAIボットへの質問ログ（お客様からの質問）】
${chatLogs.map(l => `- ${l}`).join('\n')}

出力要件：
- 質問ログから傾向を分析し、何をご案内すべきかを分かりやすくまとめること。
- 分析結果の解説（「〇〇という質問が多いので〜」等）は不要です。そのまま追加マニュアルとしてスタッフに見せられる文章のみを出力してください。
- 丁寧で分かりやすい言葉遣いにすること。
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || '改善案を生成できませんでした。';
  } catch (err) {
    console.error("AI Improvement Generation Error:", err);
    return 'エラーが発生しました。';
  }
}
