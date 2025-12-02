import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from "@google/genai";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { systemPrompt, recipe, dietaryRequirements, history, message, audio } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY is not set' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });

    let combinedSystemInstruction = `${systemPrompt}\n\nCONTEXT - RECIPE:\n${recipe}`;
    
    if (dietaryRequirements) {
      combinedSystemInstruction += `\n\nIMPORTANT - DIETARY REQUIREMENTS:\n${dietaryRequirements}\nEnsure all advice respects these requirements.`;
    }

    // Construct contents
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contents = history.map((h: any) => ({
      role: h.role,
      parts: h.parts,
    }));

    const newParts = [];
    if (message) newParts.push({ text: message });
    if (audio) {
      newParts.push({
        inlineData: {
          mimeType: "audio/webm;codecs=opus", 
          data: audio
        }
      });
    }

    if (newParts.length > 0) {
      contents.push({ role: 'user', parts: newParts });
    }

    // Use the model that was confirmed to exist
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        systemInstruction: {
             parts: [{ text: combinedSystemInstruction }]
        },
      },
      contents: contents,
    });

    // response.text is a getter in the new SDK
    const text = response.text;

    return NextResponse.json({ text });

  } catch (error: unknown) {
    console.error('Error in chat API:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
