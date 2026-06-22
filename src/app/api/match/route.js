import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req) {
  try {
    const { resume, jobDesc } = await req.json();

    if (!resume?.trim() || !jobDesc?.trim()) {
      return new Response(
        JSON.stringify({ error: "Both resume and job description are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `You are an expert recruiter and ATS (Applicant Tracking System) analyst. Analyze the match between this resume and job description.

RESUME:
${resume}

JOB DESCRIPTION:
${jobDesc}

Return ONLY valid JSON (no markdown, no explanation) in exactly this format:
{
  "overall": 72,
  "verdict": "Strong Candidate",
  "summary": "One sentence summary of the match",
  "categories": [
    { "name": "Skills Match", "score": 80, "note": "brief note" },
    { "name": "Experience Level", "score": 70, "note": "brief note" },
    { "name": "Education", "score": 65, "note": "brief note" },
    { "name": "Keywords / ATS", "score": 75, "note": "brief note" },
    { "name": "Culture Fit", "score": 60, "note": "brief note" }
  ],
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "tip": "One actionable tip to improve chances"
}

Scoring guide:
- 85-100: Excellent match
- 70-84: Strong candidate  
- 50-69: Moderate match
- 30-49: Weak match
- 0-29: Poor match

Be honest and realistic. Base scores purely on evidence in the resume vs requirements in the job description.`,
        },
      ],
    });

    const raw = message.content[0].text.trim();
    // Strip any accidental markdown fences
    const clean = raw.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Match API error:", error);
    return new Response(JSON.stringify({ error: "Failed to analyze match" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
