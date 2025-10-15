import { Type } from "@google/genai";

export const taskAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        aiSuggestedPriority: {
            type: Type.STRING,
            description: "The priority of the task, derived from the urgency and impact in the title/description.",
            enum: ['Low', 'Medium', 'High', 'Urgent'],
        },
        aiTimeEstimate: {
            type: Type.NUMBER,
            description: "The estimated time needed for the task, in hours (e.g., 0.5, 2, 8). Use 0 if impossible to guess.",
        },
        aiTags: {
            type: Type.ARRAY,
            description: "A list of 3-5 relevant keywords or tags for categorization (e.g., 'API', 'Design', 'Meeting').",
            items: { type: Type.STRING },
        },
        aiSmartCategory: {
            type: Type.STRING,
            description: "The inferred category or area of life for this task (e.g., 'Work', 'Finance', 'Home Maintenance').",
        }
    },
    required: ["aiSuggestedPriority", "aiTimeEstimate", "aiTags", "aiSmartCategory"],
};