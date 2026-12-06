import { GoogleGenAI } from '@google/genai';
import type { Job } from 'bullmq';
import { connection as redisPublisher } from '../../config/redis';
import Task from '../../models/TaskModel';
import User from '../../models/UserModel';
import Project from '../../models/ProjectModel';
import { getTasksForPersonalAnalysis, getTasksForProjectAnalysis } from '../dataFetchers';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const AI_ANALYSIS_CHANNEL = 'AI_ANALYSIS_CHANNEL';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const generateAiAnalysisPrompt = (title: string, description: string): string => {
  return `
        You are an expert Task Analyst AI. Your goal is to refine and categorize a user-submitted task 
        based on its title and description. You MUST return your response as a single JSON object 
        that strictly adheres to the provided JSON schema.

        **CRITICAL INSTRUCTIONS:**
        1. **Refine Description:** Based on the title and existing description, provide a more detailed, 
           clear, and structured description (2-4 sentences max).
        2. **Determine Priority:** Choose one value from the provided priority list.
        3. **Suggest Category/Tags:** Provide a single, relevant category and three relevant tags.

        **TASK DETAILS:**
        Title: "${title}"
        Description: "${description}"

        Analyze the details and provide the JSON output.
    `.trim();
};

const analysisSchema = {
  type: 'object',
  properties: {
    suggestedDescription: {
      type: 'string',
      description: 'A refined, clear, and more structured description (2-4 sentences).',
    },
    priority: {
      type: 'string',
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      description: 'The suggested priority for the task.',
    },
    category: {
      type: 'string',
      description: 'A single, short suggested category or functional area for the task.',
    },
    tags: {
      type: 'array',
      items: { type: 'string' },
      description: 'A list of 3 relevant keywords or tags for the task.',
    },
  },
  required: ['suggestedDescription', 'priority', 'category', 'tags'],
};

const personalAnalyticsSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    priorityBreakdown: {
      type: 'object',
      properties: {
        Low: { type: 'number' },
        Medium: { type: 'number' },
        High: { type: 'number' },
        Urgent: { type: 'number' },
      },
      required: ['Low', 'Medium', 'High', 'Urgent'],
    },
  },
  required: ['summary', 'priorityBreakdown'],
};

const projectAnalyticsSchema = {
  type: 'object',
  properties: {
    healthSummary: { type: 'string' },
    bottlenecks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          issue: { type: 'string' },
          details: { type: 'string' },
        },
        required: ['issue', 'details'],
      },
    },
  },
  required: ['healthSummary', 'bottlenecks'],
};

export const aiProcessor = async (job: Job) => {
  const { name, data } = job;
  console.log(`[AI-PROCESSOR] Job received: ${name}. Data:`, data);

  try {
    switch (name) {
      case 'analyzeTask':
        await handleAnalyzeTask(data);
        break;

      case 'analyzePersonalTasks':
        console.log(`[AI WORKER] Starting personal analytics for User: ${data.userId}`);
        await handlePersonalAnalytics(data.userId);
        break;

      case 'analyzeProjectTasks':
        await handleProjectAnalytics(data.userId, data.projectId);
        break;

      default:
        throw new Error(`Unknown job name in aiQueue: ${name}`);
    }
  } catch (error) {
    console.error(`[AI-PROCESSOR] JOB FAILED: ${job.id} | ${name} |`, error);
    throw error;
  }
};

const handleAnalyzeTask = async (data: {
  taskId: string;
  taskTitle: string;
  taskDescription?: string;
}) => {
  const { taskId, taskTitle, taskDescription = '' } = data;

  console.log(`[AI WORKER] Starting analysis for Task ID: ${taskId}`);

  try {
    const fullPrompt = generateAiAnalysisPrompt(taskTitle, taskDescription);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: analysisSchema as NonNullable<
          Parameters<typeof ai.models.generateContent>[0]['config']
        >['responseSchema'],
      },
    });

    const jsonText = response.text?.trim() || '{}';
    const analysis = JSON.parse(jsonText);

    const updatedTask = await Task.findByIdAndUpdate(
      taskId,
      {
        aiSuggestedDescription: analysis.suggestedDescription,
        aiSuggestedPriority: analysis.priority,
        category: analysis.category,
        aiTags: analysis.tags,
      },
      { new: true }
    );

    if (!updatedTask) {
      throw new Error(`Task ${taskId} not found during AI update.`);
    }

    console.log(
      `[AI WORKER] Analysis complete for ${updatedTask.title}. Priority set to ${analysis.priority}.`
    );

    const notificationData = {
      taskId: updatedTask._id.toString(),
      userId: updatedTask.owner.toString(),
      analysis: {
        tags: analysis.tags,
        priority: analysis.priority,
        category: analysis.category,
        description: analysis.suggestedDescription,
      },
    };

    await redisPublisher.publish(AI_ANALYSIS_CHANNEL, JSON.stringify(notificationData));

    return { status: 'AI analysis saved' };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[AI WORKER] Error processing task ${taskId}: ${message}`);
    throw error;
  }
};

const handlePersonalAnalytics = async (userId: string) => {
  console.log(`[AI WORKER] Starting personal analytics for User: ${userId}`);

  try {
    const rawTasks = await getTasksForPersonalAnalysis(userId);

    const totalTasks = rawTasks.length;
    const completedTasks = rawTasks.filter((t) => t.status === 'Done').length;
    const createdAtDates = rawTasks.map((t) => t.createdAt);

    const daysActive =
      createdAtDates.length > 1
        ? Math.max(
            1,
            (new Date().getTime() -
              new Date(
                Math.min(...createdAtDates.map((d: Date | string) => new Date(d).getTime()))
              ).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 1;
    const avgDailyTasks = +(totalTasks / daysActive).toFixed(2);
    let aiSummary = 'No tasks to analyze.';
    let aiPriorityBreakdown = { Low: 0, Medium: 0, High: 0, Urgent: 0 };

    if (rawTasks.length > 0) {
      const dataSummary = rawTasks.map((t) => ({
        title: t.title,
        status: t.status,
        priority: t.priority,
        tags: t.tags,
      }));

      const analysisPrompt = `
        Analyze the user's ${totalTasks} tasks. Provide:
        1. A 2-3 sentence productivity summary.
        2. Priority breakdown as percentages (total 100%).

        Tasks: ${JSON.stringify(dataSummary.slice(0, 50))}... (truncated)
      `;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: analysisPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: personalAnalyticsSchema as NonNullable<
              Parameters<typeof ai.models.generateContent>[0]['config']
            >['responseSchema'],
          },
        });

        const jsonText = response.text?.trim();
        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          aiSummary = parsed.summary || aiSummary;
          aiPriorityBreakdown = parsed.priorityBreakdown || aiPriorityBreakdown;
        }
      } catch (aiError: unknown) {
        const message = aiError instanceof Error ? aiError.message : String(aiError);
        console.warn(`[AI WORKER] AI failed, using fallback:`, message);
      }
    }

    await User.findByIdAndUpdate(userId, {
      personalAnalytics: {
        lastAnalyzed: new Date(),
        summary: aiSummary,
        priorityBreakdown: aiPriorityBreakdown,
        totalTasks,
        completedTasks,
        avgDailyTasks,
      },
    });

    console.log(`[AI WORKER] Personal analytics saved for User: ${userId}`);
  } catch (error: unknown) {
    console.error(`[AI WORKER] Critical error for User ${userId}:`, error);
    throw error;
  }
};

const handleProjectAnalytics = async (userId: string, projectId: string) => {
  console.log(`[AI WORKER] Starting project analytics for Project: ${projectId}`);

  try {
    const rawTasks = await getTasksForProjectAnalysis(userId, projectId);

    const totalTasks = rawTasks.length;
    const completedTasks = rawTasks.filter((t) => t.status === 'Done').length;
    const createdAtDates = rawTasks.map((t) => t.createdAt);

    const daysActive =
      createdAtDates.length > 1
        ? Math.max(
            1,
            (new Date().getTime() -
              new Date(
                Math.min(...createdAtDates.map((d: Date | string) => new Date(d).getTime()))
              ).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 1;
    const avgDailyTasks = +(totalTasks / daysActive).toFixed(2);

    let healthSummary = 'No tasks in project.';
    let bottlenecks = [];

    if (rawTasks.length > 0) {
      const analysisPrompt = `
        Project has ${rawTasks.length} tasks. Analyze health and bottlenecks.
        Return JSON with healthSummary (1 sentence) and bottlenecks (array of issues).
      `;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: analysisPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: projectAnalyticsSchema as NonNullable<
              Parameters<typeof ai.models.generateContent>[0]['config']
            >['responseSchema'],
          },
        });

        const jsonText = response.text?.trim();
        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          healthSummary = parsed?.healthSummary || healthSummary;
          bottlenecks = parsed?.bottlenecks || [];
        }
      } catch (aiError: unknown) {
        const message = aiError instanceof Error ? aiError.message : String(aiError);
        console.warn(`[AI WORKER] Project AI failed:`, message);
      }
    }

    await Project.findByIdAndUpdate(projectId, {
      projectAnalytics: {
        lastAnalyzed: new Date(),
        healthSummary,
        bottlenecks,
        totalTasks,
        completedTasks,
        avgDailyTasks,
      },
    });

    console.log(`[AI WORKER] Project analytics saved for Project: ${projectId}`);
  } catch (error: unknown) {
    console.error(`[AI WORKER] Error for Project ${projectId}:`, error);
    throw error;
  }
};
