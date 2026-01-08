import { GoogleGenAI } from '@google/genai';
import pkg from 'bullmq';
const { RetryError } = pkg;
import { connection as redisPublisher } from '../../config/redis.js';
import Task from '../../models/TaskModel.js';
import User from '../../models/UserModel.js';
import Project from '../../models/ProjectModel.js';
import { getTasksForPersonalAnalysis, getTasksForProjectAnalysis } from '../dataFetchers.js';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const AI_ANALYSIS_CHANNEL = 'AI_ANALYSIS_CHANNEL';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const generateAiAnalysisPrompt = (title, description) => {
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
    type: "object",
    properties: {
        suggestedDescription: {
            type: "string",
            description: "A refined, clear, and more structured description (2-4 sentences)."
        },
        priority: {
            type: "string",
            enum: ["Low", "Medium", "High", "Urgent"],
            description: "The suggested priority for the task."
        },
        category: {
            type: "string",
            description: "A single, short suggested category or functional area for the task."
        },
        tags: {
            type: "array",
            items: { type: "string" },
            description: "A list of 3 relevant keywords or tags for the task."
        }
    },
    required: ["suggestedDescription", "priority", "category", "tags"]
};


// === ADD THESE SCHEMAS AT TOP ===
const personalAnalyticsSchema = {
    type: "object",
    properties: {
        summary: { type: "string" },
        priorityBreakdown: {
            type: "object",
            properties: {
                Low: { type: "number" },
                Medium: { type: "number" },
                High: { type: "number" },
                Urgent: { type: "number" },
            },
            required: ["Low", "Medium", "High", "Urgent"],
        },
    },
    required: ["summary", "priorityBreakdown"],
};

const projectAnalyticsSchema = {
    type: "object",
    properties: {
        healthSummary: { type: "string" },
        bottlenecks: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    issue: { type: "string" },
                    details: { type: "string" },
                },
                required: ["issue", "details"],
            },
        },
    },
    required: ["healthSummary", "bottlenecks"],
};


export const aiProcessor = async (job) => {
    const { name, data } = job;
    console.log(`[AI-PROCESSOR] Job received: ${name}. Data:`, data);


    try {
        switch (name) {
            case 'analyzeTask':
                await handleAnalyzeTask(data)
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
        throw error; // Let BullMQ handle retry
    }
};

//Handler: Analyze Task
const handleAnalyzeTask = async (data) => {
    const { taskId, taskTitle, taskDescription } = data;

    console.log(`[AI WORKER] Starting analysis for Task ID: ${taskId}`);

    try {
        const fullPrompt = generateAiAnalysisPrompt(taskTitle, taskDescription);

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: fullPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: analysisSchema,
            },
        });

        const jsonText = response.text.trim();
        const analysis = JSON.parse(jsonText);

        const updatedTask = await Task.findByIdAndUpdate(
            taskId,
            {
                aiSuggestedDescription: analysis.suggestedDescription,
                aiSuggestedPriority: analysis.priority,
                aiSuggestedCategory: analysis.category,
                aiSuggestedTags: analysis.tags,
                aiAnalysisDate: new Date(),
            },
            { new: true }
        );

        if (!updatedTask) {
            throw new Error(`Task ${taskId} not found during AI update.`);
        }

        console.log(`[AI WORKER] Analysis complete for ${updatedTask.title}. Priority set to ${analysis.priority}.`);



        const notificationData = {
            taskId: updatedTask._id.toString(),
            userId: updatedTask.owner.toString(),
            analysis: {
                tags: analysis.tags,
                priority: analysis.priority,
                category: analysis.category,
                description: analysis.suggestedDescription
            }
        };

        await redisPublisher.publish(
            AI_ANALYSIS_CHANNEL,
            JSON.stringify(notificationData)
        );

        return { status: 'AI analysis saved' };

    } catch (error) {
        console.error(`[AI WORKER] Error processing task ${taskId}: ${error.message}`);
        throw new RetryError(error.message);
    }
}


//Handler: Personal Analytics
const handlePersonalAnalytics = async (userId) => {
    console.log(`[AI WORKER] Starting personal analytics for User: ${userId}`);

    try {
        const rawTasks = await getTasksForPersonalAnalysis(userId);
        

        const totalTasks = rawTasks.length;
        const completedTasks = rawTasks.filter((t) => t.status === "Done").length;
        const createdAtDates = rawTasks.map((t) => t.createdAt);

        const daysActive =
            createdAtDates.length > 1
                ? Math.max(
                    1,
                    (new Date() - new Date(Math.min(...createdAtDates.map((d) => new Date(d))))) /
                    (1000 * 60 * 60 * 24)
                )
                : 1;
        const avgDailyTasks = +(totalTasks / daysActive).toFixed(2);
        let aiSummary = "No tasks to analyze.";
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
                    model: "gemini-2.5-flash",
                    contents: analysisPrompt,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: personalAnalyticsSchema,
                    },
                });

                const jsonText = response.text?.trim();
                if (jsonText) {
                    const parsed = JSON.parse(jsonText);
                    aiSummary = parsed.summary || aiSummary;
                    aiPriorityBreakdown = parsed.priorityBreakdown || aiPriorityBreakdown;
                }
            } catch (aiError) {
                console.warn(`[AI WORKER] AI failed, using fallback:`, aiError.message);
                // Continue with fallback
            }
        }

        // === ALWAYS SAVE — EVEN IF AI FAILS ===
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
    } catch (error) {
        console.error(`[AI WORKER] Critical error for User ${userId}:`, error);
        throw new RetryError(`Analytics failed: ${error.message}`);
    }
};


// Handler: Project Analytics
const handleProjectAnalytics = async (userId, projectId) => {
    console.log(`[AI WORKER] Starting project analytics for Project: ${projectId}`);

    try {
        const rawTasks = await getTasksForProjectAnalysis(userId, projectId);

        const totalTasks = rawTasks.length;
        const completedTasks = rawTasks.filter((t) => t.status === "Done").length;
        const createdAtDates = rawTasks.map((t) => t.createdAt);

        const daysActive =
            createdAtDates.length > 1
                ? Math.max(
                    1,
                    (new Date() - new Date(Math.min(...createdAtDates.map((d) => new Date(d))))) /
                    (1000 * 60 * 60 * 24)
                )
                : 1;
        const avgDailyTasks = +(totalTasks / daysActive).toFixed(2);

        let healthSummary = "No tasks in project.";
        let bottlenecks = [];

        if (rawTasks.length > 0) {
            const dataSummary = rawTasks.map(t => ({
                title: t.title,
                status: t.status,
                priority: t.priority,
                assignedTo: t.assignedTo?.toString(),
                tags: t.tags,
            }));

            const analysisPrompt = `
        Project has ${rawTasks.length} tasks. Analyze health and bottlenecks.
        Return JSON with healthSummary (1 sentence) and bottlenecks (array of issues).
      `;

            try {
                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: analysisPrompt,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: projectAnalyticsSchema,
                    },
                });

                const jsonText = response.text?.trim();
                if (jsonText) {
                    const parsed = JSON.parse(jsonText);
                    healthSummary = parsed?.healthSummary;
                    bottlenecks = parsed?.bottlenecks;
                }
            } catch (aiError) {
                console.warn(`[AI WORKER] Project AI failed:`, aiError.message);
            }
        }

        await Project.findByIdAndUpdate(projectId, {
            projectAnalytics: {
                lastAnalyzed: new Date(),
                healthSummary,
                bottlenecks,
                totalTasks,
                completedTasks,
                avgDailyTasks
            },
        });

        console.log(`[AI WORKER] Project analytics saved for Project: ${projectId}`);
    } catch (error) {
        console.error(`[AI WORKER] Error for Project ${projectId}:`, error);
        throw new RetryError(`Project analytics failed: ${error.message}`);
    }
};