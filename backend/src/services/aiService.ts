import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { taskAnalysisSchema } from '../utils/schemas/taskAnalysisSchema';
import { subtasksGenSchema } from '../utils/schemas/subtasksGenSchema';
import CustomError from '../utils/customError';

dotenv.config({ path: './.env' });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface TaskAnalysisResult {
  aiSuggestedPriority: 'Low' | 'Medium' | 'High' | 'Urgent';
  aiTimeEstimate: number;
  aiTags: string[];
  aiSmartCategory: string;
}

export interface SubtasksGenResult {
  subtasks: string[];
}

const analyzeTaskDetails = async (
  title: string,
  description = ''
): Promise<TaskAnalysisResult> => {
  if (!process.env.GEMINI_API_KEY) {
    throw new CustomError('FATAL: GEMINI_API_KEY is not configured.', 500);
  }

  const prompt = `Analyze the following task and provide structured suggestions. 
    Task Title: "${title}"
    Task Description: "${description}"
    
    Based on this information:
    1. Determine the task's priority (Low, Medium, High, Urgent).
    2. Estimate the time required in hours.
    3. Generate 3-5 relevant tags.
    4. Infer the most likely category (e.g., Work, Personal, Finance, Health).

    Provide the output strictly as a JSON object matching the provided schema.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: taskAnalysisSchema as NonNullable<
          Parameters<typeof ai.models.generateContent>[0]['config']
        >['responseSchema'],
      },
    });

    const jsonText = response.text?.trim() || '{}';
    return JSON.parse(jsonText);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Gemini AI Analysis Error:', message);
    throw new CustomError('Failed to analyze task details using AI.', 500);
  }
};

const generateSubtasksForTask = async (
  title: string,
  description = ''
): Promise<SubtasksGenResult> => {
  if (!process.env.GEMINI_API_KEY) {
    throw new CustomError('FATAL: GEMINI_API_KEY is not configured.', 500);
  }

  const prompt = `Break down the following task into 3-5 actionable subtasks.
    Task Title: "${title}"
    Task Description: "${description}"

    Provide the output strictly as a JSON object with a 'subtasks' array of strings.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: subtasksGenSchema as NonNullable<
          Parameters<typeof ai.models.generateContent>[0]['config']
        >['responseSchema'],
      },
    });

    const jsonText = response.text?.trim() || '{"subtasks":[]}';
    return JSON.parse(jsonText);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Gemini AI Subtask Generation Error:', message);
    throw new CustomError('Failed to generate subtasks using AI.', 500);
  }
};

export { analyzeTaskDetails, generateSubtasksForTask };
