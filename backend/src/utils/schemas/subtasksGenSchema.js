export const subtasksGenSchema = {
    type: "object",
    properties: {
        subtasks: {
            type: "array",
            items: {
                type: "string",
                description: "The title of the subtask."
            },
            description: "A list of subtasks generated for the task."
        }
    },
    required: ["subtasks"]
};
