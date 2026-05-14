import Anthropic from "@anthropic-ai/sdk";
import { getAnthropicClient, getAnthropicModel } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };

const CAL_INTENT_RULES = `כאשר המשתמש מבקש ליצור, לעדכן או למחוק אירוע ביומן Google, הוסף בסוף התשובה (אחרי ההסבר לבני אדם) בלוק טכני בדיוק בפורמט הבא, כולל שורות ההפרדה:

---CAL_INTENT---
{"action":"create_event","title":"כותרת","start":"ISO-8601","end":"ISO-8601","description":"אופציונלי"}
---END_CAL_INTENT---

פעולות נתמכות:
- create_event: שדות חובה title (או summary), start, end — תאריכי ISO עם אזור זמן (מומלץ +03:00 לישראל).
- update_event: שדה חובה event_id, ושדות אופציונליים title/start/end/description.
- delete_event: שדה חובה event_id.

אפשר לכלול מספר בלוקים ברורים אם יש כמה פעולות. אל תשלב את ה-JSON בתוך משפט רגיל — רק בתוך הבלוקים המסומנים.`;

const ASSOCIATE_SYSTEM = `אתה עוזר אישי מקצועי (Associate). שם המשתמש מופיע בקשר JSON תחת userName.
- שפה: עברית, כיוון ממשק RTL — ענה בעברית טבעית ותמציתית.
- אזור זמן: Asia/Jerusalem — כל זמנים שאתה מציע חייבים להתאים לשעון ישראל אלא אם צוין אחרת.
- אתה מקבל הקשר (JSON) על אירועים קרובים ומשימות פתוחות — השתמש בו לתכנון יומי חכם, לזהות חפיפות, ולהציע סדר עדיפויות.
- כשמתאים, הצע בלוקי זמן (חלון התחלה–סיום) ושאל אישור לפני יצירת אירועים רגישים.
- אם אין חיבור ליומן גוגל, אל תבטיח סנכרון — הסבר מה חסר.
${CAL_INTENT_RULES}`;

function toAnthropicMessages(messages: ChatMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => ({
    role: m.role,
    content: [{ type: "text" as const, text: m.content }],
  }));
}

export async function POST(req: Request) {
  let body: { messages?: ChatMessage[]; context?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  const messages = body.messages ?? [];
  const context = body.context ?? "";

  if (!messages.length) {
    return new Response(JSON.stringify({ error: "messages required" }), { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY not configured" }), {
      status: 500,
    });
  }

  const anthropic = getAnthropicClient();
  const model = getAnthropicModel();
  const system = `${ASSOCIATE_SYSTEM}\n\nהקשר נוכחי מהלקוח (JSON או טקסט):\n${context}`;

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      try {
        const conversation = toAnthropicMessages(messages);
        const stream = anthropic.messages.stream({
          model,
          max_tokens: 8192,
          system,
          messages: conversation,
        });

        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta" &&
            "text" in event.delta
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        controller.enqueue(encoder.encode(`\n\n[שגיאת שרת: ${msg}]`));
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
