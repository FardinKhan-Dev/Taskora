import { GoogleGenerativeAI } from '@google/genai';
import pkg from 'bullmq';
const { RetryError } = pkg;
import Task from '../../models/TaskModel.js';
import User from '../../models/UserModel.js';
import Project from '../../models/ProjectModel.js';
import { getTasksForPersonalAnalysis, getTasksForProjectAnalysis } from '../dataFetchers.js';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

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


export const aiProcessor = async (job) => {
    const { name, data } = job;


    switch (name) {
        case 'analyzeTask':
            await handleAnalyzeTask(data)
            break;

        case 'analyzePersonalTasks':
            await handlePersonalAnalytics(data.userId);
            break;

        case 'analyzeProjectTasks':
            await handleProjectAnalytics(data.projectId);
            break;

        default:
            throw new Error(`Unknown job name in aiQueue: ${name}`);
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

        return {
            status: 'AI analysis saved',
            tags: analysis.tags,
            priority: analysis.priority,
            category: analysis.category,
            description: analysis.suggestedDescription
        };

    } catch (error) {
        console.error(`[AI WORKER] Error processing task ${taskId}: ${error.message}`);
        throw new RetryError(error.message);
    }
}


//Handler: Personal Analytics
const handlePersonalAnalytics = async (userId) => {
    console.log(`[AI WORKER] Starting personal analytics for User: ${userId}`);
    const rawTasks = await getTasksForPersonalAnalysis(userId);


    const dataSummary = rawTasks.map(t => ({
        title: t.title, status: t.status, priority: t.priority, tags: t.tags
    }));

    const analysisPrompt = `Analyze the following task data for user productivity trends: ${JSON.stringify(dataSummary)}. 
        Provide a concise summary of the user's focus, identify the top 3 most common tags/categories, 
        and calculate the percentage breakdown of task priority (Low/Medium/High/Urgent) for open tasks. 
        Return the result in a single JSON object with fields: summary, topTags, priorityBreakdown.`;

    const model = ai.models.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const response = await model.generateContent(analysisPrompt);
    const analysis = JSON.parse(response.text.trim());


    await User.findByIdAndUpdate(userId, {
        personalAnalytics: {
            lastAnalyzed: new Date(),
            summary: analysis.summary,
            priorityBreakdown: analysis.priorityBreakdown,
        }
    });
    console.log(`[AI WORKER] Personal analytics completed and saved for User: ${userId}`);
};


// Handler: Project Analytics
const handleProjectAnalytics = async (projectId) => {
    console.log(`[AI WORKER] Starting project analytics for Project: ${projectId}`);
    const rawTasks = await getTasksForProjectAnalysis(projectId);


    const dataSummary = rawTasks.map(t => ({
        title: t.title, status: t.status, priority: t.priority, assignedTo: t.assignedTo, tags: t.tags
    }));

    const analysisPrompt = `Analyze the following project task data: ${JSON.stringify(dataSummary)}. 
        Provide a concise summary of the project's health (on track/at risk), identify 
        any potential bottlenecks (e.g., one user assigned too many tasks, or a tag with many 'Blocked' tasks), 
        and highlight key areas of focus. Return a single JSON object with fields: healthSummary and bottlenecks (array of objects).`;

    const model = ai.models.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const response = await model.generateContent(analysisPrompt);
    const analysis = JSON.parse(response.text.trim());


    await Project.findByIdAndUpdate(projectId, {
        projectAnalytics: {
            lastAnalyzed: new Date(),
            healthSummary: analysis.healthSummary,
            bottlenecks: analysis.bottlenecks,
        }
    });
    console.log(`[AI WORKER] Project analytics completed and saved for Project: ${projectId}`);
};