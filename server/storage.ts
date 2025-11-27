import { InsertUser, User, Task, Achievement, Admin, InsertAdmin, BugReport, InsertBugReport } from "@shared/schema";
import { users, tasks, achievements, admins, bugReports } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserReputation(userId: number, amount: number): Promise<User>;
  getAllTasks(): Promise<Task[]>;
  getTasksByCategory(category: string): Promise<Task[]>;
  getUserAchievements(userId: number): Promise<Achievement[]>;
  createAchievement(userId: number, taskId: number): Promise<Achievement>;
  createAchievementSubmission(userId: number, taskId: number, comment?: string, fileUrl?: string): Promise<Achievement>;
  getPendingAchievements(): Promise<Array<Achievement & { user: User; task: Task }>>;
  approveAchievement(achievementId: number, adminId: number): Promise<Achievement>;
  rejectAchievement(achievementId: number, adminId: number): Promise<Achievement>;
  getLeaderboard(): Promise<User[]>;
  
  // Admin methods
  getAdmin(id: number): Promise<Admin | undefined>;
  getAdminByUsername(username: string): Promise<Admin | undefined>;
  createAdmin(admin: InsertAdmin): Promise<Admin>;
  getAllUsers(): Promise<User[]>;
  createTask(task: { title: string; description: string; category: string; reputationReward: number; difficulty: string }): Promise<Task>;
  updateTask(id: number, task: Partial<{ title: string; description: string; category: string; reputationReward: number; difficulty: string }>): Promise<Task>;
  deleteTask(id: number): Promise<void>;
  setUserReputation(userId: number, reputation: number): Promise<User>;
  
  // Bug report methods
  createBugReport(bugReport: InsertBugReport): Promise<BugReport>;
  getAllBugReports(): Promise<Array<BugReport & { user: User; task: Task }>>;
  updateBugReportStatus(id: number, status: string, adminId: number): Promise<BugReport>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });

    this.initializeTasks();
    this.initializeAdmin();
  }

  private async initializeTasks() {
    const existingTasks = await db.select().from(tasks);

    if (existingTasks.length === 0) {
      const initialTasks = [
        {
          title: "Первый вход",
          description: "Войдите в платформу впервые",
          category: "onboarding",
          reputationReward: 10,
          difficulty: "easy"
        },
        {
          title: "Обновление профиля",
          description: "Добавьте аватар в свой профиль",
          category: "profile",
          reputationReward: 20,
          difficulty: "easy"
        },
        {
          title: "Участие в мероприятии",
          description: "Примите участие в общественном мероприятии",
          category: "community",
          reputationReward: 50,
          difficulty: "medium"
        }
      ];

      await db.insert(tasks).values(initialTasks);
    }
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserReputation(userId: number, amount: number): Promise<User> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) throw new Error("User not found");

    const newReputation = user.reputation + amount;
    const newLevel = Math.floor(newReputation / 100) + 1;

    const [updatedUser] = await db
      .update(users)
      .set({ 
        reputation: newReputation,
        level: newLevel 
      })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser;
  }

  async getAllTasks(): Promise<Task[]> {
    return await db.select().from(tasks);
  }

  async getTasksByCategory(category: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.category, category));
  }

  async getUserAchievements(userId: number): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId));
  }

  async createAchievement(userId: number, taskId: number): Promise<Achievement> {
    const [achievement] = await db
      .insert(achievements)
      .values({
        userId,
        taskId,
        completedAt: new Date(),
        status: "approved"
      })
      .returning();

    return achievement;
  }

  async createAchievementSubmission(userId: number, taskId: number, comment?: string, fileUrl?: string): Promise<Achievement> {
    const [achievement] = await db
      .insert(achievements)
      .values({
        userId,
        taskId,
        completedAt: new Date(),
        status: "pending",
        comment: comment || null,
        fileUrl: fileUrl || null,
      })
      .returning();

    return achievement;
  }

  async getPendingAchievements(): Promise<Array<Achievement & { user: User; task: Task }>> {
    const pendingAchievements = await db
      .select({
        id: achievements.id,
        userId: achievements.userId,
        taskId: achievements.taskId,
        completedAt: achievements.completedAt,
        status: achievements.status,
        comment: achievements.comment,
        fileUrl: achievements.fileUrl,
        reviewedAt: achievements.reviewedAt,
        reviewedBy: achievements.reviewedBy,
        user: {
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          reputation: users.reputation,
          level: users.level
        },
        task: {
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          category: tasks.category,
          reputationReward: tasks.reputationReward,
          difficulty: tasks.difficulty
        }
      })
      .from(achievements)
      .leftJoin(users, eq(achievements.userId, users.id))
      .leftJoin(tasks, eq(achievements.taskId, tasks.id))
      .where(eq(achievements.status, "pending"));

    return pendingAchievements as Array<Achievement & { user: User; task: Task }>;
  }

  async approveAchievement(achievementId: number, adminId: number): Promise<Achievement> {
    // Get the achievement first to get task info
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, achievementId));
    if (!achievement) throw new Error("Achievement not found");

    const [task] = await db.select().from(tasks).where(eq(tasks.id, achievement.taskId));
    if (!task) throw new Error("Task not found");

    // Update achievement status
    const [updatedAchievement] = await db
      .update(achievements)
      .set({
        status: "approved",
        reviewedAt: new Date(),
        reviewedBy: adminId
      })
      .where(eq(achievements.id, achievementId))
      .returning();

    // Award reputation to user
    await this.updateUserReputation(achievement.userId, task.reputationReward);

    return updatedAchievement;
  }

  async rejectAchievement(achievementId: number, adminId: number): Promise<Achievement> {
    const [updatedAchievement] = await db
      .update(achievements)
      .set({
        status: "rejected",
        reviewedAt: new Date(),
        reviewedBy: adminId
      })
      .where(eq(achievements.id, achievementId))
      .returning();

    return updatedAchievement;
  }

  async getLeaderboard(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.reputation))
      .limit(10);
  }

  // Admin methods
  async getAdmin(id: number): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.id, id));
    return admin;
  }

  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.username, username));
    return admin;
  }

  async createAdmin(insertAdmin: InsertAdmin): Promise<Admin> {
    const [admin] = await db.insert(admins).values(insertAdmin).returning();
    return admin;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.reputation));
  }

  async createTask(task: { title: string; description: string; category: string; reputationReward: number; difficulty: string }): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: number, taskUpdate: Partial<{ title: string; description: string; category: string; reputationReward: number; difficulty: string }>): Promise<Task> {
    const [updatedTask] = await db
      .update(tasks)
      .set(taskUpdate)
      .where(eq(tasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  async setUserReputation(userId: number, reputation: number): Promise<User> {
    const newLevel = Math.floor(reputation / 100) + 1;
    const [updatedUser] = await db
      .update(users)
      .set({ 
        reputation: reputation,
        level: newLevel 
      })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser;
  }

  // Bug report methods
  async createBugReport(insertBugReport: InsertBugReport): Promise<BugReport> {
    const [bugReport] = await db.insert(bugReports).values(insertBugReport).returning();
    return bugReport;
  }

  async getAllBugReports(): Promise<Array<BugReport & { user: User; task: Task }>> {
    const allBugReports = await db
      .select({
        id: bugReports.id,
        taskId: bugReports.taskId,
        userId: bugReports.userId,
        description: bugReports.description,
        createdAt: bugReports.createdAt,
        status: bugReports.status,
        reviewedBy: bugReports.reviewedBy,
        reviewedAt: bugReports.reviewedAt,
        user: {
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          reputation: users.reputation,
          level: users.level
        },
        task: {
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          category: tasks.category,
          reputationReward: tasks.reputationReward,
          difficulty: tasks.difficulty
        }
      })
      .from(bugReports)
      .leftJoin(users, eq(bugReports.userId, users.id))
      .leftJoin(tasks, eq(bugReports.taskId, tasks.id))
      .orderBy(desc(bugReports.createdAt));

    return allBugReports as Array<BugReport & { user: User; task: Task }>;
  }

  async updateBugReportStatus(id: number, status: string, adminId: number): Promise<BugReport> {
    const [updatedBugReport] = await db
      .update(bugReports)
      .set({
        status,
        reviewedAt: new Date(),
        reviewedBy: adminId
      })
      .where(eq(bugReports.id, id))
      .returning();

    if (!updatedBugReport) {
      throw new Error("Bug report not found");
    }

    return updatedBugReport;
  }

  private async initializeAdmin() {
    const existingAdmin = await this.getAdminByUsername("admin");
    
    if (!existingAdmin) {
      // Create default admin with password "admin123"
      const { scrypt, randomBytes } = await import("crypto");
      const { promisify } = await import("util");
      const scryptAsync = promisify(scrypt);
      
      const salt = randomBytes(16).toString("hex");
      const buf = (await scryptAsync("admin123", salt, 64)) as Buffer;
      const hashedPassword = `${buf.toString("hex")}.${salt}`;

      await this.createAdmin({
        username: "admin",
        password: hashedPassword
      });
    }
  }
}

export const storage = new DatabaseStorage();