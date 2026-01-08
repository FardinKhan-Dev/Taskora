import handlebars from 'handlebars';
import path from 'path';
import fs from 'fs/promises';
import dotenv from 'dotenv';


dotenv.config({path: './.env'});


const templateCache = {};
const TEMPLATES_DIR = path.resolve('src', 'templates');

const getTemplate = async (templateName) => {
    if (templateCache[templateName]) {
        return templateCache[templateName];
    }
    
    const filePath = path.join(TEMPLATES_DIR, templateName);
    
    try {
        const source = await fs.readFile(filePath, 'utf-8');
        console.log("Source", source);
        
        const template = handlebars.compile(source);
        templateCache[templateName] = template;
        return template;
    } catch (error) {
        console.error(`Error loading email template ${templateName}:`, error);
        throw new Error(`Failed to load email template: ${templateName}`);
    }
};

export const renderTemplate = async (templateName, data) => {
    const template = await getTemplate(templateName);
    
    const defaultData = {
        currentYear: new Date().getFullYear(),
        appUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    };
    
    return template({ ...defaultData, ...data });
};