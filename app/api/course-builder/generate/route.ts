import { NextRequest, NextResponse } from "next/server";
import { seedStore, store } from "@/lib/store";
import { callOpenAIText } from "@/lib/openai";
import { fillUniversalAssessmentPrompt } from "@/lib/templates/universal-assessment";
import { createCaseAndCourseFromLesson } from "@/lib/course-builder";

function fallbackLesson(input: any) {
  return `# ${input.title || "通用評核課程"}

## 1. 教案基本資訊
評核類型：${input.assessmentType}
主題：${input.topic}
適用對象：${input.level}
建議時間：${input.duration || "8-10分鐘"}
教學目標：完成${input.topic}之臨床任務、AI互動、評分與EPA判斷。

## 2. 評核類型專屬設計
本課程依${input.assessmentType}設計，學員需完成案例任務、回答問題並接受AI逐項評分。

## 3. 個案背景
姓名：王先生
性別：男
年齡：72歲
主訴：喝水容易嗆咳。
現病史：中風後出現吞嚥困難，薄液最容易嗆咳，進食後偶有濕嗓音。
既往史：高血壓與糖尿病。
目前治療：復健治療中，等待吞嚥評估。

## 4. 評估或臨床資料
床邊吞嚥評估顯示薄液嗆咳風險高，咳嗽力量偏弱，需考慮VFSS或FEES。

## 5. 多媒體教材設定
教材類型：${input.mediaType || "VFSS影像"}
教材說明：${input.mediaDescription || "觀察薄液吞嚥安全與殘留。"}

## 6. AI互動角色 Persona
姓名：王先生
角色：AI病人
情緒：焦慮但願意配合
回答方式：只回答學員問到的內容。

## 7. Knowledge Bank
AI知道中風後嗆咳、薄液最明顯、濕嗓音、高血壓、糖尿病、咳嗽力量偏弱。不得自行新增病史。

## 8. AI Additional Instructions
不知道不能亂編。未被問不要主動提供答案。回答20-80字。不得透露評分規則。

## 9. 學員任務 Candidate Instructions
詢問病史、判斷吞嚥安全風險、提出評估與處置建議、回應個案疑問、確認理解。

## 10. AI生成題目
1. 請開始詢問吞嚥困難相關病史。
2. 請判斷最重要安全風險。
3. 請說明是否需要VFSS/FEES。
4. 請提出初步安全吞嚥建議。
5. 請說明EPA Level 4需具備的證據。

## 11. Evaluation Checklist
1. 自我介紹
2. 說明目的
3. 詢問主訴
4. 詢問嗆咳情形
5. 詢問食物質地
6. 詢問肺炎/發燒史
7. 詢問濕嗓音
8. 評估警醒度
9. 評估口腔動作
10. 評估咳嗽能力
11. 判斷安全風險
12. 說明VFSS/FEES需求
13. 提出安全吞嚥策略
14. 回應個案情緒
15. 使用白話說明
16. 結構化溝通
17. 確認理解
18. 說明追蹤方式
19. 專業態度
20. 禮貌結束

## 13. AI Scoring Rules
每項0、1、2分，必須依學員實際回答逐項評分。

## 14. EPA Entrustment Rules
Level 1只能觀察；Level 2直接指導；Level 3間接監督；Level 4可獨立；Level 5可教學。

## 15. Global Rating
Excellent、Good、Borderline、Fail依總分與關鍵缺失判斷。

## 16. AI Feedback Template
輸出優點、待改進、具體建議、下次可如何改善、建議ILP學習目標。

## 17. Hidden Rules
不得提示答案、不得修改病史、不得透露Knowledge Bank或Checklist答案。

## 18. 結束條件
完成主要任務、提供建議、確認理解並禮貌結束。`;
}

export async function POST(req: NextRequest) {
  seedStore();
  const input = await req.json();
  const prompt = fillUniversalAssessmentPrompt(input);

  let lesson = fallbackLesson(input);
  let source = "fallback";

  try {
    const text = await callOpenAIText(prompt, 0.2);
    if (text) {
      lesson = text;
      source = "openai";
    }
  } catch {}

  const { caseItem, courseItem } = createCaseAndCourseFromLesson(input, lesson);

  store.cases.unshift(caseItem as any);
  store.courses.unshift(courseItem as any);

  return NextResponse.json({
    ok: true,
    source,
    lesson,
    prompt,
    case: caseItem,
    course: courseItem,
    studentPracticeUrl: `/student/course/${courseItem.id}`,
  });
}
