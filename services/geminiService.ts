import { GoogleGenAI, Type } from "@google/genai";
import { User, ShiftRequirement, ShiftAllocation } from '../types';

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function validateProfile(profileData: any): Promise<{ isValid: boolean, errors: { field: string, message: string }[] }> {
  try {
    const ai = getAI();
    const prompt = `以下のアルバイトスタッフのプロフィール情報をチェックし、間違えや不自然な点があれば指摘してください。
特に以下の点を確認してください：
- フリガナ(nameKana)に漢字が含まれていないか
- 口座番号(accountNumber)が7桁の数字であるか
- 電話番号(phone)の桁数やフォーマットが日本のものとして適切か
- 「その他」の銀行名が不自然でないか（実在しそうか）

【重要】
住所や最寄り駅と、銀行の支店名が地理的に離れていても、会社指定口座などで作成する場合があるため、地理的な不一致は絶対にエラーや不自然な点として指摘しないでください。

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
                  field: { type: Type.STRING, description: "エラーのあるプロパティ名 (例: nameKana, accountNumber)" },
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

// 簡易的なExcelスケジュール解析モック（デモ用）
export async function parseScheduleFromExcel(base64Data: string): Promise<any> {
  // 実際にはGeminiにbase64Dataを渡して解析させるが、ここではデモ用の固定データを返す
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        {
          date: '2023-10-01',
          gatherTime: '09:00',
          openTime: '11:00',
          closeTime: '21:00',
          stageEvents: [
            { time: '12:00', title: 'オープニング・乾杯' },
            { time: '15:00', title: 'ドイツバンドステージ①' },
            { time: '18:00', title: 'ドイツバンドステージ②' }
          ]
        },
        {
          date: '2023-10-02',
          gatherTime: '09:30',
          openTime: '11:00',
          closeTime: '21:00',
          stageEvents: [
            { time: '14:00', title: '大道芸ステージ' },
            { time: '19:00', title: 'ドイツバンドステージ' }
          ]
        }
      ]);
    }, 1500);
  });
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