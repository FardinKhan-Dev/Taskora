import { test, expect, type Page } from '@playwright/test';

const mockUnauthenticatedApi = async (page: Page) => {
  await page.route('**/api/v2/**', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'fail', statusCode: 401, message: 'Unauthorized' }),
    });
  });
};

const mockAuthenticatedApi = async (page: Page) => {
  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Fardin Khan',
    email: 'fardin@example.com',
    role: 'Owner',
    isVerified: true,
    avatar: '',
    preferences: { theme: 'light', language: 'en' },
  };

  await page.route('**/api/v2/**', async (route) => {
    const url = route.request().url();

    if (url.includes('/users/user')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          statusCode: 200,
          message: 'User retrieved',
          data: { user: mockUser },
        }),
      });
    }

    if (url.includes('/tasks/alltasks')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          statusCode: 200,
          message: 'Tasks retrieved',
          data: {
            tasks: [
              {
                _id: 'task-1',
                title: 'Review Q4 Roadmap',
                status: 'In Progress',
                priority: 'High',
                dueDate: new Date().toISOString(),
                subtasks: [],
                tags: ['planning'],
              },
            ],
            pagination: { total: 1, page: 1, limit: 20 },
          },
        }),
      });
    }

    if (url.includes('/projects')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          statusCode: 200,
          message: 'Projects retrieved',
          data: {
            projects: [
              {
                _id: 'proj-1',
                name: 'Taskora Alpha',
                description: 'Core release project',
                userRole: 'Owner',
                membersCount: 3,
                createdAt: new Date().toISOString(),
              },
            ],
          },
        }),
      });
    }

    if (url.includes('/analytics/personal')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          statusCode: 200,
          message: 'Personal analytics retrieved',
          data: {
            totalTasks: 4,
            statusSummary: { 'To Do': 1, 'In Progress': 2, Done: 1 },
            prioritySummary: { Low: 1, Medium: 1, High: 2, Urgent: 0 },
            dueThisWeek: 2,
            completionRate: 25,
            analytics: {
              summary: 'Steady weekly progress across active tasks.',
              priorityBreakdown: { Low: 25, Medium: 25, High: 50, Urgent: 0 },
              totalTasks: 4,
              completedTasks: 1,
              avgDailyTasks: 1.2,
              lastAnalyzed: new Date().toISOString(),
            },
          },
        }),
      });
    }

    if (url.includes('/team-members')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          statusCode: 200,
          message: 'OK',
          data: { teamMembers: [], receivedInvites: [], sentInvites: [], joinedTeams: [] },
        }),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'success', statusCode: 200, message: 'OK', data: {} }),
    });
  });
};

test.describe('Taskora Frontend E2E', () => {
  test('renders landing page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Taskora/i);
    await expect(page.locator('body')).toBeVisible();
  });

  test('login page validates empty form and toggles password visibility', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign In to Your Account')).toBeVisible();

    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText('Invalid email address format.')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters')).toBeVisible();

    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toBeVisible();
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(page.getByRole('button', { name: 'Hide password' })).toBeVisible();
  });

  test('navigates from login to register and forgot password pages', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Sign Up' }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.goto('/login');
    await page.getByRole('link', { name: /forgot/i }).click();
    await expect(page).toHaveURL(/\/forgotPassword$/);
  });

  test('redirects unauthenticated user from /dashboard to /login', async ({ page }) => {
    await mockUnauthenticatedApi(page);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('renders dashboard for authenticated user with mocked /api/v2 data', async ({ page }) => {
    await mockAuthenticatedApi(page);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Fardin Khan').first()).toBeVisible();
  });

  test('renders tasks page with mocked tasks (/tasks)', async ({ page }) => {
    await mockAuthenticatedApi(page);
    await page.goto('/tasks');
    await expect(page).toHaveTitle(/Tasks \| Taskora/i);
    await expect(page.getByText('Review Q4 Roadmap').first()).toBeVisible();
  });

  test('renders kanban board page (/tasks/kanban)', async ({ page }) => {
    await mockAuthenticatedApi(page);
    await page.goto('/tasks/kanban');
    await expect(page).toHaveTitle(/Kanban Board \| Taskora/i);
    await expect(page.getByText('Review Q4 Roadmap').first()).toBeVisible();
  });

  test('renders projects page with mocked projects (/projects)', async ({ page }) => {
    await mockAuthenticatedApi(page);
    await page.goto('/projects');
    await expect(page).toHaveTitle(/Projects \| Taskora/i);
    await expect(page.getByText('Taskora Alpha').first()).toBeVisible();
  });

  test('renders analytics page with mocked analytics (/analytics)', async ({ page }) => {
    await mockAuthenticatedApi(page);
    await page.goto('/analytics');
    await expect(page).toHaveTitle(/Analytics \| Taskora/i);
    await expect(page.getByText('Productivity Analytics').first()).toBeVisible();
  });
});
