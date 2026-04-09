import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DetectionResult {
  isFabric: boolean;
  defectType: string;
  confidence: number;
  boxes: { x: number; y: number; width: number; height: number }[];
}

export async function detectFabricDefects(base64Image: string): Promise<DetectionResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Analyze this image.
1. Determine if it is a fabric material.
2. If NOT fabric, respond: isFabric=false.
3. If fabric:
   - Detect defects: hole, stain, broken yarn
   - Identify their positions
4. Return JSON only in this format:
{
  "isFabric": boolean,
  "defectType": string,
  "confidence": number,
  "boxes": [{"x": number, "y": number, "width": number, "height": number}]
}
Do not return explanation.`;

  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.split(',')[1] || base64Image,
    },
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts: [imagePart, { text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isFabric: { type: Type.BOOLEAN },
            defectType: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            boxes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  width: { type: Type.NUMBER },
                  height: { type: Type.NUMBER },
                },
                required: ["x", "y", "width", "height"],
              },
            },
          },
          required: ["isFabric", "defectType", "confidence", "boxes"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result as DetectionResult;
  } catch (error) {
    console.error("Gemini Detection Error:", error);
    throw error;
  }
}
