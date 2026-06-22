import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(req) {
  try {
    const { question, resume, jobDesc } = await req.json();

    if (!question?.trim()) {
      return new Response(JSON.stringify({ error: "Question is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are an expert interview coach and real-time assistant helping a candidate during a job interview.

CANDIDATE RESUME:
${resume?.trim() || "(No resume provided — give general best-practice answers)"}

JOB DESCRIPTION:
${jobDesc?.trim() || "(No job description provided — give general best-practice answers)"}

Your role:
- Listen to interview questions and provide concise, confident answers
- Use the STAR method (Situation, Task, Action, Result) when relevant
- Tailor answers to match the candidate's background and the job requirements
- Be specific — use examples from the resume when possible
- Keep answers focused (150-250 words) and conversational
- Start with a direct answer, then elaborate with evidence`;

    const stream = await client.messages.stream({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: `The interviewer just asked: "${question}"\n\nProvide a strong, tailored answer I can use right now.`,
        },
      ],
    });

    // Stream the response back to the client
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          if (
            chunk.type === "content_block_delta" &&
            chunk.delta?.type === "text_delta"
          ) {
            const data = `data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("API error:", error);
    return new Response(JSON.stringify({ error: "Failed to get answer" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
