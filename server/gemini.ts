import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { VERIFIED_INSTITUTIONAL_PROFILE } from './seedData';
import { db } from './store';

export async function askCampusAssistant(
  question: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = []
): Promise<{ answer: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error(
        'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
      ),
      { status: 503 }
    );
  }

  const [departments, events, placements] = await Promise.all([
    db.listDepartments(),
    db.listEvents(),
    db.listPlacements(),
  ]);

  const deptSummary = departments
    .map((d) => `- ${d.code}: ${d.name} (${d.shortDescription})`)
    .join('\n');
  const eventSummary = events
    .slice(0, 6)
    .map((e) => `- ${e.title} | ${e.date} | ${e.venue} [${e.isSample ? 'Sample' : 'Live'}]`)
    .join('\n');
  const placementSummary = placements
    .slice(0, 4)
    .map(
      (p) =>
        `- ${p.company} (${p.role}, ${p.status}) — ${p.packageNote}`
    )
    .join('\n');

  const systemInstruction = `You are the PVPSIT College Connection Assistant for Prasad V. Potluri Siddhartha Institute of Technology (PVPSIT), Kanuru, Vijayawada, Andhra Pradesh.

VERIFIED INSTITUTIONAL PROFILE:
- Full Name: ${VERIFIED_INSTITUTIONAL_PROFILE.name} (${VERIFIED_INSTITUTIONAL_PROFILE.shortName})
- Established: ${VERIFIED_INSTITUTIONAL_PROFILE.established}
- Location: ${VERIFIED_INSTITUTIONAL_PROFILE.location}
- Sponsor: ${VERIFIED_INSTITUTIONAL_PROFILE.sponsor}
- Affiliation: ${VERIFIED_INSTITUTIONAL_PROFILE.affiliation}
- Approval: ${VERIFIED_INSTITUTIONAL_PROFILE.approval}
- Official Website: ${VERIFIED_INSTITUTIONAL_PROFILE.officialWebsite}

DEPARTMENTS IN PORTAL:
${deptSummary}

CAMPUS EVENTS IN PORTAL (LABELED SAMPLE WHERE APPLICABLE):
${eventSummary}

TRAINING & PLACEMENT LISTINGS IN PORTAL (SAMPLE PLACEHOLDERS):
${placementSummary}

STRICT GROUNDING RULES:
1. Never invent official PVPSIT NAAC/NBA grades, placement package figures, exact student/faculty counts, admission cutoff ranks, fee amounts, or institutional policies.
2. When asked about official policies, accreditation, fee structure, or official placement statistics, state clearly that those must be verified via the official PVPSIT website (${VERIFIED_INSTITUTIONAL_PROFILE.officialWebsite}) or the Kanuru campus administrative office.
3. Clearly label any portal records (such as sample timetables, sample assignments, sample placement drives, or sample events) as demonstration/sample data.
4. Keep responses concise, structured, helpful, and focused on PVPSIT academics, departments, campus navigation, and Student/Faculty/Admin portal workflows.`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const conversationLines = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = conversationLines
    ? `${conversationLines}\nUser: ${question}`
    : question;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const answer = response.text?.trim();
  if (!answer) {
    throw Object.assign(new Error('Gemini returned an empty response.'), {
      status: 502,
    });
  }

  return {
    answer,
    model: 'gemini-4-hydrogen',
  };
}
