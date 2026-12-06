import handlebars from 'handlebars';
import path from 'path';
import fs from 'fs/promises';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const templateCache: Record<string, handlebars.TemplateDelegate> = {};
const TEMPLATES_DIR = path.resolve('src', 'templates');

const getTemplate = async (templateName: string): Promise<handlebars.TemplateDelegate> => {
  const safeName = path.basename(templateName);
  if (!safeName.endsWith('.hbs')) {
    throw new Error(`Invalid email template requested: ${templateName}`);
  }

  if (templateCache[safeName]) {
    return templateCache[safeName];
  }

  const filePath = path.join(TEMPLATES_DIR, safeName);

  try {
    const source = await fs.readFile(filePath, 'utf-8');
    const template = handlebars.compile(source);
    templateCache[safeName] = template;
    return template;
  } catch (error) {
    console.error(`Error loading email template ${safeName}:`, error);
    throw new Error(`Failed to load email template: ${safeName}`, { cause: error });
  }
};

export const renderTemplate = async (
  templateName: string,
  data: Record<string, unknown> = {}
): Promise<string> => {
  const template = await getTemplate(templateName);

  const defaultData = {
    appName: 'Taskora',
    appTagline: 'Plan Smart with AI.',
    currentYear: new Date().getFullYear(),
    appUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  };

  const resolvedName = (data.userName || data.name || 'there') as string;

  return template({
    ...defaultData,
    ...data,
    userName: resolvedName,
    name: resolvedName,
  });
};
