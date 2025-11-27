import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Task, User, Achievement, BugReport } from "@shared/schema";
import { Plus, Edit2, Trash2, Users, Trophy, CheckCircle, XCircle, Clock, Home, AlertTriangle } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Link } from "wouter";

export default function AdminPanel() {
  const { toast } = useToast();
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    category: "",
    reputationReward: 0,
    difficulty: "easy"
  });

  // Fetch tasks and users
  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  // Fetch pending achievements for moderation
  const { data: pendingAchievements, isLoading: moderationLoading } = useQuery<Array<Achievement & { user: User; task: Task }>>({
    queryKey: ["/api/admin/moderation"],
  });

  // Fetch bug reports
  const { data: bugReports, isLoading: bugReportsLoading } = useQuery<Array<BugReport & { user: User; task: Task }>>({
    queryKey: ["/api/admin/bug-reports"],
  });

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: async (task: typeof newTask) => {
      return await apiRequest("POST", "/api/admin/tasks", task);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setNewTask({
        title: "",
        description: "",
        category: "",
        reputationReward: 0,
        difficulty: "easy"
      });
      toast({
        title: "Задание создано",
        description: "Новое задание успешно добавлено",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось создать задание",
        variant: "destructive",
      });
    },
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      return await apiRequest("DELETE", `/api/admin/tasks/${taskId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Задание удалено",
        description: "Задание успешно удалено",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось удалить задание",
        variant: "destructive",
      });
    },
  });

  // Approve achievement mutation
  const approveAchievementMutation = useMutation({
    mutationFn: async (achievementId: number) => {
      return await apiRequest("PATCH", `/api/admin/achievements/${achievementId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/moderation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Задание одобрено",
        description: "Задание успешно одобрено и репутация начислена пользователю",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось одобрить задание",
        variant: "destructive",
      });
    }
  });

  // Reject achievement mutation
  const rejectAchievementMutation = useMutation({
    mutationFn: async (achievementId: number) => {
      return await apiRequest("PATCH", `/api/admin/achievements/${achievementId}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/moderation"] });
      toast({
        title: "Задание отклонено",
        description: "Задание было отклонено",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось отклонить задание",
        variant: "destructive",
      });
    }
  });

  // Update user reputation mutation
  const updateReputationMutation = useMutation({
    mutationFn: async ({ userId, reputation }: { userId: number; reputation: number }) => {
      return await apiRequest("PATCH", `/api/admin/users/${userId}/reputation`, { reputation });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Репутация обновлена",
        description: "Репутация пользователя успешно изменена",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось обновить репутацию",
        variant: "destructive",
      });
    },
  });

  // Update bug report status mutation
  const updateBugReportMutation = useMutation({
    mutationFn: async ({ bugReportId, status }: { bugReportId: number; status: string }) => {
      return await apiRequest("PATCH", `/api/admin/bug-reports/${bugReportId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bug-reports"] });
      toast({
        title: "Статус обновлен",
        description: "Статус багрепорта успешно обновлен",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось обновить статус",
        variant: "destructive",
      });
    },
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title || !newTask.description || !newTask.category) {
      toast({
        title: "Ошибка",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      });
      return;
    }
    createTaskMutation.mutate(newTask);
  };

  const handleUpdateReputation = (userId: number, currentReputation: number) => {
    const newReputation = prompt(`Введите новую репутацию для пользователя (текущая: ${currentReputation}):`);
    if (newReputation !== null && !isNaN(Number(newReputation))) {
      updateReputationMutation.mutate({ userId, reputation: Number(newReputation) });
    }
  };

  return (
    <div className="min-h-screen">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">Админ панель</h1>
            <p className="text-muted-foreground">Управление заданиями и пользователями платформы</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/">
              <Button variant="outline" size="sm">
                <Home className="h-4 w-4 mr-2" />
                Главная
              </Button>
            </Link>
          </div>
        </div>

      <Tabs defaultValue="tasks" className="space-y-6">
        <TabsList>
          <TabsTrigger value="tasks">Задания</TabsTrigger>
          <TabsTrigger value="users">Пользователи</TabsTrigger>
          <TabsTrigger value="moderation">
            <Clock className="h-4 w-4 mr-2" />
            Модерация
            {pendingAchievements && pendingAchievements.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {pendingAchievements.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="bug-reports">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Багрепорты
            {bugReports && bugReports.filter(report => report.status === 'pending').length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {bugReports.filter(report => report.status === 'pending').length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-6">
          {/* Create Task Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Создать новое задание
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Название</Label>
                    <Input
                      id="title"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      placeholder="Название задания"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Категория</Label>
                    <Input
                      id="category"
                      value={newTask.category}
                      onChange={(e) => setNewTask({ ...newTask, category: e.target.value })}
                      placeholder="Категория"
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="description">Описание</Label>
                  <Textarea
                    id="description"
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    placeholder="Описание задания"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reputation">Награда (очки репутации)</Label>
                    <Input
                      id="reputation"
                      type="number"
                      value={newTask.reputationReward}
                      onChange={(e) => setNewTask({ ...newTask, reputationReward: Number(e.target.value) })}
                      min="1"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="difficulty">Сложность</Label>
                    <Select
                      value={newTask.difficulty}
                      onValueChange={(value) => setNewTask({ ...newTask, difficulty: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Легко</SelectItem>
                        <SelectItem value="medium">Средне</SelectItem>
                        <SelectItem value="hard">Сложно</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" disabled={createTaskMutation.isPending}>
                  {createTaskMutation.isPending ? "Создание..." : "Создать задание"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Tasks List */}
          <Card>
            <CardHeader>
              <CardTitle>Список заданий</CardTitle>
              <CardDescription>Всего заданий: {tasks?.length || 0}</CardDescription>
            </CardHeader>
            <CardContent>
              {tasksLoading ? (
                <div>Загрузка заданий...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Название</TableHead>
                      <TableHead>Категория</TableHead>
                      <TableHead>Сложность</TableHead>
                      <TableHead>Награда</TableHead>
                      <TableHead>Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks?.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell className="font-medium">{task.title}</TableCell>
                        <TableCell>{task.category}</TableCell>
                        <TableCell>
                          <Badge variant={task.difficulty === 'easy' ? 'default' : task.difficulty === 'medium' ? 'secondary' : 'destructive'}>
                            {task.difficulty === 'easy' ? 'Легко' : task.difficulty === 'medium' ? 'Средне' : 'Сложно'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Trophy className="h-4 w-4 text-yellow-500" />
                            {task.reputationReward}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteTaskMutation.mutate(task.id)}
                            disabled={deleteTaskMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Управление пользователями
              </CardTitle>
              <CardDescription>Всего пользователей: {users?.length || 0}</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div>Загрузка пользователей...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Имя пользователя</TableHead>
                      <TableHead>Репутация</TableHead>
                      <TableHead>Уровень</TableHead>
                      <TableHead>Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users?.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>{user.id}</TableCell>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Trophy className="h-4 w-4 text-yellow-500" />
                            {user.reputation}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge>{user.level}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateReputation(user.id, user.reputation)}
                          >
                            <Edit2 className="h-4 w-4 mr-1" />
                            Изменить репутацию
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="moderation" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                <CardTitle>Модерация заданий</CardTitle>
              </div>
              <CardDescription>
                Задания, отправленные пользователями на проверку
              </CardDescription>
            </CardHeader>
            <CardContent>
              {moderationLoading ? (
                <div className="text-center py-8">Загрузка...</div>
              ) : pendingAchievements && pendingAchievements.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Пользователь</TableHead>
                      <TableHead>Задание</TableHead>
                      <TableHead>Категория</TableHead>
                      <TableHead>Награда</TableHead>
                      <TableHead>Дата отправки</TableHead>
                      <TableHead>Комментарий</TableHead>
                      <TableHead>Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingAchievements.map((achievement) => (
                      <TableRow key={achievement.id}>
                        <TableCell className="font-medium">
                          {achievement.user.username}
                          <div className="text-sm text-gray-500">
                            Репутация: {achievement.user.reputation}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{achievement.task.title}</div>
                          <div className="text-sm text-gray-500 max-w-xs truncate">
                            {achievement.task.description}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {achievement.task.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Trophy className="h-4 w-4 text-yellow-500" />
                            {achievement.task.reputationReward}
                          </div>
                        </TableCell>
                        <TableCell>
                          {new Date(achievement.completedAt).toLocaleDateString('ru-RU', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </TableCell>
                        <TableCell>
                          {achievement.comment ? (
                            <div className="max-w-xs truncate" title={achievement.comment}>
                              {achievement.comment}
                            </div>
                          ) : (
                            <span className="text-gray-400">Нет комментария</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => approveAchievementMutation.mutate(achievement.id)}
                              disabled={approveAchievementMutation.isPending}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Одобрить
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => rejectAchievementMutation.mutate(achievement.id)}
                              disabled={rejectAchievementMutation.isPending}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Отклонить
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Нет заданий на модерацию</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bug-reports" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                <CardTitle>Сообщения об ошибках</CardTitle>
              </div>
              <CardDescription>
                Отчеты пользователей о проблемах с заданиями
              </CardDescription>
            </CardHeader>
            <CardContent>
              {bugReportsLoading ? (
                <div className="text-center py-8">Загрузка...</div>
              ) : bugReports && bugReports.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Пользователь</TableHead>
                      <TableHead>Задание</TableHead>
                      <TableHead>Описание проблемы</TableHead>
                      <TableHead>Статус</TableHead>
                      <TableHead>Дата создания</TableHead>
                      <TableHead>Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bugReports.map((bugReport) => (
                      <TableRow key={bugReport.id}>
                        <TableCell className="font-medium">
                          {bugReport.user.username}
                          <div className="text-sm text-gray-500">
                            ID: {bugReport.user.id}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{bugReport.task.title}</div>
                          <div className="text-sm text-gray-500">
                            {bugReport.task.category}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-md text-sm">
                            {bugReport.description}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              bugReport.status === 'pending' ? 'destructive' : 
                              bugReport.status === 'reviewed' ? 'secondary' : 'default'
                            }
                          >
                            {bugReport.status === 'pending' ? 'Ожидает' : 
                             bugReport.status === 'reviewed' ? 'Рассмотрено' : 'Решено'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(bugReport.createdAt).toLocaleDateString('ru-RU', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {bugReport.status === 'pending' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateBugReportMutation.mutate({ 
                                  bugReportId: bugReport.id, 
                                  status: 'reviewed' 
                                })}
                                disabled={updateBugReportMutation.isPending}
                              >
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Рассмотрено
                              </Button>
                            )}
                            {bugReport.status === 'reviewed' && (
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => updateBugReportMutation.mutate({ 
                                  bugReportId: bugReport.id, 
                                  status: 'resolved' 
                                })}
                                disabled={updateBugReportMutation.isPending}
                              >
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Решено
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Нет сообщений об ошибках</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
      </div>
    </div>
  );
}