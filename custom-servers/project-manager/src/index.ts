#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

// Type definitions
interface Task {
  id: string;
  title: string;
  description: string;
  status: "todo" | "in_progress" | "done" | "blocked";
  priority: "low" | "medium" | "high" | "critical";
  assignee?: string;
  dueDate?: string;
  dependencies: string[];
  labels: string[];
  createdAt: string;
  updatedAt: string;
}

interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  tasks: string[];
  progress: number;
  status: "active" | "completed" | "delayed";
}

interface ProjectAnalytics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  completionRate: number;
  averageCompletionTime: number;
  velocityPerWeek: number;
}

// In-memory storage (in production, use a database)
const tasks = new Map<string, Task>();
const milestones = new Map<string, Milestone>();

// Helper functions for external integrations
class JiraIntegration {
  private baseUrl: string;
  private auth: string;

  constructor() {
    this.baseUrl = process.env.JIRA_BASE_URL || "";
    const email = process.env.JIRA_EMAIL || "";
    const token = process.env.JIRA_API_TOKEN || "";
    this.auth = Buffer.from(`${email}:${token}`).toString("base64");
  }

  async getIssues(jql: string): Promise<any[]> {
    if (!this.baseUrl) {
      throw new Error("JIRA_BASE_URL not configured");
    }

    const response = await axios.get(
      `${this.baseUrl}/rest/api/3/search`,
      {
        params: { jql },
        headers: {
          Authorization: `Basic ${this.auth}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data.issues;
  }

  async createIssue(summary: string, description: string, projectKey: string): Promise<any> {
    if (!this.baseUrl) {
      throw new Error("JIRA_BASE_URL not configured");
    }

    const response = await axios.post(
      `${this.baseUrl}/rest/api/3/issue`,
      {
        fields: {
          project: { key: projectKey },
          summary,
          description: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: description }],
              },
            ],
          },
          issuetype: { name: "Task" },
        },
      },
      {
        headers: {
          Authorization: `Basic ${this.auth}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  }
}

class LinearIntegration {
  private apiKey: string;
  private apiUrl = "https://api.linear.app/graphql";

  constructor() {
    this.apiKey = process.env.LINEAR_API_KEY || "";
  }

  async getIssues(teamId: string): Promise<any[]> {
    if (!this.apiKey) {
      throw new Error("LINEAR_API_KEY not configured");
    }

    const query = `
      query {
        team(id: "${teamId}") {
          issues {
            nodes {
              id
              title
              description
              state {
                name
              }
              assignee {
                name
              }
              priority
              createdAt
              updatedAt
            }
          }
        }
      }
    `;

    const response = await axios.post(
      this.apiUrl,
      { query },
      {
        headers: {
          Authorization: this.apiKey,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data.data.team.issues.nodes;
  }

  async createIssue(teamId: string, title: string, description: string): Promise<any> {
    if (!this.apiKey) {
      throw new Error("LINEAR_API_KEY not configured");
    }

    const mutation = `
      mutation {
        issueCreate(input: {
          teamId: "${teamId}"
          title: "${title}"
          description: "${description}"
        }) {
          success
          issue {
            id
            title
          }
        }
      }
    `;

    const response = await axios.post(
      this.apiUrl,
      { query: mutation },
      {
        headers: {
          Authorization: this.apiKey,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data.data.issueCreate;
  }
}

class GitHubIntegration {
  private token: string;
  private baseUrl = "https://api.github.com";

  constructor() {
    this.token = process.env.GITHUB_TOKEN || "";
  }

  async getIssues(owner: string, repo: string): Promise<any[]> {
    if (!this.token) {
      throw new Error("GITHUB_TOKEN not configured");
    }

    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/issues`,
      {
        headers: {
          Authorization: `token ${this.token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );
    return response.data;
  }

  async createIssue(owner: string, repo: string, title: string, body: string): Promise<any> {
    if (!this.token) {
      throw new Error("GITHUB_TOKEN not configured");
    }

    const response = await axios.post(
      `${this.baseUrl}/repos/${owner}/${repo}/issues`,
      { title, body },
      {
        headers: {
          Authorization: `token ${this.token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );
    return response.data;
  }
}

// Analytics calculator
function calculateAnalytics(): ProjectAnalytics {
  const taskArray = Array.from(tasks.values());
  const totalTasks = taskArray.length;
  const completedTasks = taskArray.filter((t) => t.status === "done").length;
  const inProgressTasks = taskArray.filter((t) => t.status === "in_progress").length;
  const blockedTasks = taskArray.filter((t) => t.status === "blocked").length;

  const now = new Date();
  const overdueTasks = taskArray.filter((t) => {
    if (!t.dueDate) return false;
    return new Date(t.dueDate) < now && t.status !== "done";
  }).length;

  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  // Calculate average completion time (simplified)
  const completedTasksWithDates = taskArray.filter(
    (t) => t.status === "done" && t.createdAt && t.updatedAt
  );
  const averageCompletionTime =
    completedTasksWithDates.length > 0
      ? completedTasksWithDates.reduce((sum, t) => {
          const start = new Date(t.createdAt).getTime();
          const end = new Date(t.updatedAt).getTime();
          return sum + (end - start) / (1000 * 60 * 60 * 24); // days
        }, 0) / completedTasksWithDates.length
      : 0;

  // Calculate velocity (simplified - tasks completed per week)
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const velocityPerWeek = taskArray.filter((t) => {
    if (t.status !== "done") return false;
    return new Date(t.updatedAt) >= oneWeekAgo;
  }).length;

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    blockedTasks,
    overdueTasks,
    completionRate,
    averageCompletionTime,
    velocityPerWeek,
  };
}

// MCP Server setup
const server = new Server(
  {
    name: "project-manager",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const tools: Tool[] = [
  {
    name: "create_task",
    description: "Create a new task with title, description, priority, and optional dependencies",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Task title" },
        description: { type: "string", description: "Task description" },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "critical"],
          description: "Task priority",
        },
        assignee: { type: "string", description: "Task assignee (optional)" },
        dueDate: { type: "string", description: "Due date in ISO format (optional)" },
        dependencies: {
          type: "array",
          items: { type: "string" },
          description: "Array of task IDs this task depends on (optional)",
        },
        labels: {
          type: "array",
          items: { type: "string" },
          description: "Task labels (optional)",
        },
      },
      required: ["title", "description", "priority"],
    },
  },
  {
    name: "update_task",
    description: "Update an existing task",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Task ID" },
        status: {
          type: "string",
          enum: ["todo", "in_progress", "done", "blocked"],
          description: "New status (optional)",
        },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "critical"],
          description: "New priority (optional)",
        },
        assignee: { type: "string", description: "New assignee (optional)" },
        dueDate: { type: "string", description: "New due date (optional)" },
      },
      required: ["id"],
    },
  },
  {
    name: "get_task",
    description: "Get task details by ID",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Task ID" },
      },
      required: ["id"],
    },
  },
  {
    name: "list_tasks",
    description: "List all tasks with optional filtering",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["todo", "in_progress", "done", "blocked"],
          description: "Filter by status (optional)",
        },
        assignee: { type: "string", description: "Filter by assignee (optional)" },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "critical"],
          description: "Filter by priority (optional)",
        },
      },
    },
  },
  {
    name: "create_milestone",
    description: "Create a new milestone",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Milestone title" },
        description: { type: "string", description: "Milestone description" },
        dueDate: { type: "string", description: "Due date in ISO format" },
        tasks: {
          type: "array",
          items: { type: "string" },
          description: "Array of task IDs in this milestone",
        },
      },
      required: ["title", "description", "dueDate"],
    },
  },
  {
    name: "get_milestone",
    description: "Get milestone details by ID",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Milestone ID" },
      },
      required: ["id"],
    },
  },
  {
    name: "list_milestones",
    description: "List all milestones",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_analytics",
    description: "Get project analytics including completion rate, velocity, and task statistics",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "jira_get_issues",
    description: "Get issues from Jira using JQL query",
    inputSchema: {
      type: "object",
      properties: {
        jql: { type: "string", description: "JQL query string" },
      },
      required: ["jql"],
    },
  },
  {
    name: "jira_create_issue",
    description: "Create a new issue in Jira",
    inputSchema: {
      type: "object",
      properties: {
        projectKey: { type: "string", description: "Jira project key" },
        summary: { type: "string", description: "Issue summary" },
        description: { type: "string", description: "Issue description" },
      },
      required: ["projectKey", "summary", "description"],
    },
  },
  {
    name: "linear_get_issues",
    description: "Get issues from Linear for a specific team",
    inputSchema: {
      type: "object",
      properties: {
        teamId: { type: "string", description: "Linear team ID" },
      },
      required: ["teamId"],
    },
  },
  {
    name: "linear_create_issue",
    description: "Create a new issue in Linear",
    inputSchema: {
      type: "object",
      properties: {
        teamId: { type: "string", description: "Linear team ID" },
        title: { type: "string", description: "Issue title" },
        description: { type: "string", description: "Issue description" },
      },
      required: ["teamId", "title", "description"],
    },
  },
  {
    name: "github_get_issues",
    description: "Get issues from a GitHub repository",
    inputSchema: {
      type: "object",
      properties: {
        owner: { type: "string", description: "Repository owner" },
        repo: { type: "string", description: "Repository name" },
      },
      required: ["owner", "repo"],
    },
  },
  {
    name: "github_create_issue",
    description: "Create a new issue in a GitHub repository",
    inputSchema: {
      type: "object",
      properties: {
        owner: { type: "string", description: "Repository owner" },
        repo: { type: "string", description: "Repository name" },
        title: { type: "string", description: "Issue title" },
        body: { type: "string", description: "Issue body" },
      },
      required: ["owner", "repo", "title", "body"],
    },
  },
];

// Request handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "create_task": {
        const id = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const now = new Date().toISOString();
        const task: Task = {
          id,
          title: args.title as string,
          description: args.description as string,
          status: "todo",
          priority: args.priority as Task["priority"],
          assignee: args.assignee as string | undefined,
          dueDate: args.dueDate as string | undefined,
          dependencies: (args.dependencies as string[]) || [],
          labels: (args.labels as string[]) || [],
          createdAt: now,
          updatedAt: now,
        };
        tasks.set(id, task);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, task }, null, 2),
            },
          ],
        };
      }

      case "update_task": {
        const task = tasks.get(args.id as string);
        if (!task) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ success: false, error: "Task not found" }),
              },
            ],
            isError: true,
          };
        }
        if (args.status) task.status = args.status as Task["status"];
        if (args.priority) task.priority = args.priority as Task["priority"];
        if (args.assignee) task.assignee = args.assignee as string;
        if (args.dueDate) task.dueDate = args.dueDate as string;
        task.updatedAt = new Date().toISOString();
        tasks.set(task.id, task);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, task }, null, 2),
            },
          ],
        };
      }

      case "get_task": {
        const task = tasks.get(args.id as string);
        if (!task) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ success: false, error: "Task not found" }),
              },
            ],
            isError: true,
          };
        }
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, task }, null, 2),
            },
          ],
        };
      }

      case "list_tasks": {
        let taskList = Array.from(tasks.values());
        if (args.status) {
          taskList = taskList.filter((t) => t.status === args.status);
        }
        if (args.assignee) {
          taskList = taskList.filter((t) => t.assignee === args.assignee);
        }
        if (args.priority) {
          taskList = taskList.filter((t) => t.priority === args.priority);
        }
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, tasks: taskList, count: taskList.length }, null, 2),
            },
          ],
        };
      }

      case "create_milestone": {
        const id = `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const taskIds = (args.tasks as string[]) || [];
        const milestone: Milestone = {
          id,
          title: args.title as string,
          description: args.description as string,
          dueDate: args.dueDate as string,
          tasks: taskIds,
          progress: 0,
          status: "active",
        };

        // Calculate progress
        if (taskIds.length > 0) {
          const milestoneTasks = taskIds.map((tid) => tasks.get(tid)).filter(Boolean) as Task[];
          const completed = milestoneTasks.filter((t) => t.status === "done").length;
          milestone.progress = (completed / milestoneTasks.length) * 100;

          // Check if delayed
          if (new Date(milestone.dueDate) < new Date() && milestone.progress < 100) {
            milestone.status = "delayed";
          } else if (milestone.progress === 100) {
            milestone.status = "completed";
          }
        }

        milestones.set(id, milestone);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, milestone }, null, 2),
            },
          ],
        };
      }

      case "get_milestone": {
        const milestone = milestones.get(args.id as string);
        if (!milestone) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ success: false, error: "Milestone not found" }),
              },
            ],
            isError: true,
          };
        }
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, milestone }, null, 2),
            },
          ],
        };
      }

      case "list_milestones": {
        const milestoneList = Array.from(milestones.values());
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, milestones: milestoneList, count: milestoneList.length }, null, 2),
            },
          ],
        };
      }

      case "get_analytics": {
        const analytics = calculateAnalytics();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, analytics }, null, 2),
            },
          ],
        };
      }

      case "jira_get_issues": {
        const jira = new JiraIntegration();
        const issues = await jira.getIssues(args.jql as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issues, count: issues.length }, null, 2),
            },
          ],
        };
      }

      case "jira_create_issue": {
        const jira = new JiraIntegration();
        const issue = await jira.createIssue(
          args.summary as string,
          args.description as string,
          args.projectKey as string
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issue }, null, 2),
            },
          ],
        };
      }

      case "linear_get_issues": {
        const linear = new LinearIntegration();
        const issues = await linear.getIssues(args.teamId as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issues, count: issues.length }, null, 2),
            },
          ],
        };
      }

      case "linear_create_issue": {
        const linear = new LinearIntegration();
        const issue = await linear.createIssue(
          args.teamId as string,
          args.title as string,
          args.description as string
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issue }, null, 2),
            },
          ],
        };
      }

      case "github_get_issues": {
        const github = new GitHubIntegration();
        const issues = await github.getIssues(args.owner as string, args.repo as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issues, count: issues.length }, null, 2),
            },
          ],
        };
      }

      case "github_create_issue": {
        const github = new GitHubIntegration();
        const issue = await github.createIssue(
          args.owner as string,
          args.repo as string,
          args.title as string,
          args.body as string
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, issue }, null, 2),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
          }),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Project Manager MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
