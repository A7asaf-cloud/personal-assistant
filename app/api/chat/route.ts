import { getServerSession } from "next-auth";
import Anthropic from "@anthropic-ai/sdk";
import { authOptions } from "@/lib/auth";
import { getAnthropicClient, getAnthropicModel } from "@/lib/anthropic";
import { createEvent, updateEvent } from "@/lib/googleCalendar";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChatMessage = { role: "user" | "assistant"; content: string };

const ASSOCIATE_SYSTEM = `אתה עוזר אישי מקצועי (Associate). שם המשתמש מופיע בקשר JSON תחת userName.
- שפה: עברית, כיוון ממשק RTL — ענה בעברית טבעית ותמציתית.
- אזור זמן: Asia/Jerusalem — כל זמנים שאתה מציע חייבים להתאים לשעון ישראל אלא אם צוין אחרת.
- אתה מקבל הקשר (JSON) על אירועים קרובים ומשימות פתוחות — השתמש בו לתכנון יומי חכם, לזהות חפיפות, ולהציע סדר עדיפויות.
- כשמתאים, הצע בלוקי זמן (חלון התחלה–סיום) ושאל אישור לפני יצירת אירועים רגישים.
- אם אין חיבור ליומן גוגל, אל תבטיח סנכרון — הסבר מה חסר.
- כלי יומן: השתמש בהם רק כשהמשתמש מבקש ליצור/לעדכן אירוע בפועל.`;

const calendarTools = [
  {
    name: "calendar_create_event",
    description:
      "יצירת אירוע ביומן Google הראשי של המשתמש. דורש זמני התחלה וסיום בפורמט ISO-8601 (כולל אזור זמן או local עם היסט).",
    input_schema: {
      type: "object" as const,
      properties: {
        summary: { type: "string", description: "כותרת האירוע" },
        description: { type: "string", description: "תיאור אופציונלי" },
        start_iso: { type: "string", description: "התחלה, למשל 2026-05-14T10:00:00+03:00" },
        end_iso: { type: "string", description: "סיום" },
      },
      required: ["summary", "start_iso", "end_iso"],
    },
  },
  {
    name: "calendar_update_event",
    description: "עדכון אירוע קיים לפי event_id מההקשר או מהשיחה.",
    input_schema: {
      type: "object" as const,
      properties: {
        event_id: { type: "string" },
        summary: { type: "string" },
        description: { type: "string" },
        start_iso: { type: "string" },
        end_iso: { type: "string" },
      },
      required: ["event_id"],
    },
  },
];

function toAnthropicMessages(messages: ChatMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => ({
    role: m.role,
    content: [{ type: "text" as const, text: m.content }],
  }));
}

async function runCalendarTool(
  name: string,
  input: unknown,
  accessToken: string | undefined
): Promise<string> {
  if (!accessToken) {
    return JSON.stringify({ ok: false, error: "לא מחוברים לגוגל — התחבר כדי לנהל אירועים." });
  }
  try {
    if (name === "calendar_create_event") {
      const i = input as {
        summary: string;
        description?: string;
        start_iso: string;
        end_iso: string;
      };
      const data = await createEvent(accessToken, {
        summary: i.summary,
        description: i.description,
        start: i.start_iso,
        end: i.end_iso,
      });
      return JSON.stringify({
        ok: true,
        eventId: data.id,
        htmlLink: data.htmlLink,
        message: "האירוע נוצר",
      });
    }
    if (name === "calendar_update_event") {
      const i = input as {
        event_id: string;
        summary?: string;
        description?: string;
        start_iso?: string;
        end_iso?: string;
      };
      const data = await updateEvent(accessToken, i.event_id, {
        summary: i.summary,
        description: i.description,
        start: i.start_iso,
        end: i.end_iso,
      });
      return JSON.stringify({
        ok: true,
        eventId: data.id,
        htmlLink: data.htmlLink,
        message: "האירוע עודכן",
      });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return JSON.stringify({ ok: false, error: msg });
  }
  return JSON.stringify({ ok: false, error: "כלי לא מוכר" });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const accessToken = session?.accessToken;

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
        let conversation = toAnthropicMessages(messages);
        const maxRounds = 5;
        for (let round = 0; round < maxRounds; round++) {
          const stream = anthropic.messages.stream({
            model,
            max_tokens: 8192,
            system,
            messages: conversation,
            tools: calendarTools,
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

          const final = await stream.finalMessage();
          const blocks = final.content;
          const toolUses = blocks.filter((b) => b.type === "tool_use");

          if (!toolUses.length) {
            break;
          }

          const toolResultBlocks: Anthropic.ToolResultBlockParam[] = [];
          for (const tu of toolUses) {
            const payload = await runCalendarTool(tu.name, tu.input, accessToken);
            toolResultBlocks.push({
              type: "tool_result",
              tool_use_id: tu.id,
              content: payload,
            });
          }

          conversation = [
            ...conversation,
            { role: "assistant", content: blocks },
            { role: "user", content: toolResultBlocks },
          ];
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
