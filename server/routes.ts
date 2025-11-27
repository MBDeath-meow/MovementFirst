import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertBugReportSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

const bugReportStatusSchema = z.enum(["pending", "reviewed", "resolved"]);

// Initialize OpenAI client
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Get all tasks
  app.get("/api/tasks", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const tasks = await storage.getAllTasks();
    res.json(tasks);
  });

  // Get tasks by category
  app.get("/api/tasks/:category", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const tasks = await storage.getTasksByCategory(req.params.category);
    res.json(tasks);
  });

  // Get user achievements
  app.get("/api/achievements", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const achievements = await storage.getUserAchievements(req.user.id);
    res.json(achievements);
  });

  // Submit a task for review
  app.post("/api/achievements", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const { taskId, comment } = req.body;
    const tasks = await storage.getAllTasks();
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      return res.status(404).send("Task not found");
    }

    const achievement = await storage.createAchievementSubmission(req.user.id, taskId, comment);
    res.json({ achievement, message: "Задание отправлено на проверку" });
  });

  // Get leaderboard
  app.get("/api/leaderboard", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const leaderboard = await storage.getLeaderboard();
    res.json(leaderboard);
  });

  // Submit bug report
  app.post("/api/bug-reports", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const validatedData = insertBugReportSchema.parse({
        ...req.body,
        userId: req.user.id
      });
      
      // Verify task exists
      const tasks = await storage.getAllTasks();
      const task = tasks.find(t => t.id === validatedData.taskId);
      if (!task) {
        return res.status(404).send("Task not found");
      }
      
      const bugReport = await storage.createBugReport(validatedData);
      res.json({ bugReport, message: "Сообщение об ошибке отправлено" });
    } catch (error) {
      res.status(400).send(error instanceof Error ? error.message : "Validation error");
    }
  });

  // Admin login
  app.post("/api/admin/login", async (req, res) => {
    const { username, password } = req.body;
    const admin = await storage.getAdminByUsername(username);
    
    if (!admin) {
      return res.status(401).send("Invalid credentials");
    }

    const { scrypt, timingSafeEqual } = await import("crypto");
    const { promisify } = await import("util");
    const scryptAsync = promisify(scrypt);
    
    const [hashed, salt] = admin.password.split(".");
    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(password, salt, 64)) as Buffer;
    
    if (!timingSafeEqual(hashedBuf, suppliedBuf)) {
      return res.status(401).send("Invalid credentials");
    }

    const adminUser = { ...admin, isAdmin: true };
    req.login(adminUser as any, (err) => {
      if (err) return res.status(500).send(err.message);
      res.json(adminUser);
    });
  });

  // Check if admin is authenticated
  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user?.isAdmin) {
      return res.sendStatus(403);
    }
    next();
  };

  // Get all users (admin only)
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users);
  });

  // Update user reputation (admin only)
  app.patch("/api/admin/users/:id/reputation", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    const { reputation } = req.body;
    
    if (isNaN(reputation)) {
      return res.status(400).send("Invalid reputation value");
    }

    const user = await storage.setUserReputation(userId, reputation);
    res.json(user);
  });

  // Create new task (admin only)
  app.post("/api/admin/tasks", requireAdmin, async (req, res) => {
    const { title, description, category, reputationReward, difficulty } = req.body;
    
    if (!title || !description || !category || !reputationReward || !difficulty) {
      return res.status(400).send("Missing required fields");
    }

    const task = await storage.createTask({
      title,
      description,
      category,
      reputationReward,
      difficulty
    });
    res.json(task);
  });

  // Update task (admin only)
  app.patch("/api/admin/tasks/:id", requireAdmin, async (req, res) => {
    const taskId = parseInt(req.params.id);
    const updates = req.body;
    
    const task = await storage.updateTask(taskId, updates);
    res.json(task);
  });

  // Delete task (admin only)
  app.delete("/api/admin/tasks/:id", requireAdmin, async (req, res) => {
    const taskId = parseInt(req.params.id);
    await storage.deleteTask(taskId);
    res.sendStatus(200);
  });

  // Get pending achievements for moderation (admin only)
  app.get("/api/admin/moderation", requireAdmin, async (req, res) => {
    const pendingAchievements = await storage.getPendingAchievements();
    res.json(pendingAchievements);
  });

  // Approve achievement (admin only)
  app.patch("/api/admin/achievements/:id/approve", requireAdmin, async (req, res) => {
    const achievementId = parseInt(req.params.id);
    const adminId = req.user!.id;
    
    try {
      const achievement = await storage.approveAchievement(achievementId, adminId);
      res.json({ achievement, message: "Задание одобрено" });
    } catch (error) {
      res.status(404).send(error instanceof Error ? error.message : "Achievement not found");
    }
  });

  // Reject achievement (admin only)
  app.patch("/api/admin/achievements/:id/reject", requireAdmin, async (req, res) => {
    const achievementId = parseInt(req.params.id);
    const adminId = req.user!.id;
    
    try {
      const achievement = await storage.rejectAchievement(achievementId, adminId);
      res.json({ achievement, message: "Задание отклонено" });
    } catch (error) {
      res.status(404).send(error instanceof Error ? error.message : "Achievement not found");
    }
  });

  // Get all bug reports (admin only)
  app.get("/api/admin/bug-reports", requireAdmin, async (req, res) => {
    const bugReports = await storage.getAllBugReports();
    res.json(bugReports);
  });

  // Update bug report status (admin only)
  app.patch("/api/admin/bug-reports/:id", requireAdmin, async (req, res) => {
    const bugReportId = parseInt(req.params.id);
    const adminId = req.user!.id;
    
    try {
      const parsedStatus = bugReportStatusSchema.parse(req.body.status);
      
      const bugReport = await storage.updateBugReportStatus(bugReportId, parsedStatus, adminId);
      res.json({ bugReport, message: "Статус обновлен" });
    } catch (error) {
      if (error instanceof Error && error.message === "Bug report not found") {
        res.status(404).send("Bug report not found");
      } else {
        res.status(400).send(error instanceof Error ? error.message : "Invalid request");
      }
    }
  });

  // AI Chat endpoint
  app.post("/api/chat", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { message } = req.body;
      console.log('Chat request received:', { message: message?.substring(0, 50) });
      
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).send("Message is required");
      }

      if (!process.env.OPENAI_API_KEY) {
        console.error('OPENAI_API_KEY is not set');
        throw new Error('API key not configured');
      }
      
      console.log('Making request to OpenAI API...');
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages: [
          {
            role: 'system',
            content: `Ты - ИИ-помощник платформы "Движение Первых", российской молодежной организации. 

Основная информация о платформе:
- Система достижений с заданиями разных категорий (спорт, образование, творчество, экология, волонтерство)
- Пользователи выполняют задания, получают репутацию и поднимаются по уровням
- Есть таблица лидеров и система модерации заданий
- Геймификация с наградами и признанием достижений

Твоя роль:
1. Отвечай на вопросы о сервисе и его функциях
2. Предлагай идеи для новых заданий и активностей
3. Помогай с мотивацией и планированием участия
4. Общайся дружелюбно и поощряй активность

Отвечай на русском языке, кратко и по делу. Поддерживай позитивный настрой и стимулируй участие в мероприятиях организации.`
          },
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      });

      console.log('OpenAI response received');

      const aiMessage = response.choices?.[0]?.message?.content;

      if (!aiMessage) {
        console.error('No AI message in response:', JSON.stringify(response, null, 2));
        throw new Error('No response from AI model');
      }

      console.log('Successful chat response sent');
      res.json({ 
        message: aiMessage,
        success: true 
      });

    } catch (error) {
      console.error('Chat API error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      res.status(500).json({ 
        error: 'Извините, произошла ошибка. Попробуйте позже.',
        success: false 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
