import { useQuery } from "@tanstack/react-query";
import { Task } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, AlertTriangle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";

export default function TasksList() {
  const { toast } = useToast();
  const { data: tasks, isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });
  
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [comment, setComment] = useState("");
  const [bugReportTask, setBugReportTask] = useState<Task | null>(null);
  const [bugDescription, setBugDescription] = useState("");

  const completeTask = async (taskId: number) => {
    try {
      await apiRequest("POST", "/api/achievements", { 
        taskId: taskId,
        comment: comment 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/achievements"] });
      toast({
        title: "Задание отправлено на проверку!",
        description: "Ваше задание будет проверено администратором. После одобрения вы получите репутацию.",
      });
      setSelectedTask(null);
      setPhoto(null);
      setComment("");
    } catch (error) {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось выполнить задание",
        variant: "destructive",
      });
    }
  };

  const submitBugReport = async () => {
    if (!bugReportTask || !bugDescription.trim()) return;
    
    try {
      await apiRequest("POST", "/api/bug-reports", {
        taskId: bugReportTask.id,
        description: bugDescription.trim()
      });
      
      toast({
        title: "Сообщение отправлено!",
        description: "Ваше сообщение об ошибке отправлено администратору.",
      });
      
      setBugReportTask(null);
      setBugDescription("");
    } catch (error) {
      toast({
        title: "Ошибка",
        description: error instanceof Error ? error.message : "Не удалось отправить сообщение",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div>Загрузка заданий...</div>;
  }

  return (
    <div className="space-y-4">
      {tasks?.map((task) => (
        <Card key={task.id}>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{task.title}</CardTitle>
                <CardDescription>{task.description}</CardDescription>
              </div>
              <Badge variant="secondary">
                {task.difficulty === 'easy' ? 'Легко' : 
                 task.difficulty === 'medium' ? 'Средне' : 'Сложно'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                <span>{task.reputationReward} очков репутации</span>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setSelectedTask(task)}>
                  Выполнить
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setBugReportTask(task)}
                  data-testid={`button-bug-report-${task.id}`}
                >
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  Сообщить об ошибке
                </Button>
              </div>

      <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Выполнение задания</DialogTitle>
            <DialogDescription>
              {selectedTask?.description}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
              />
            </div>
            <div>
              <Textarea
                placeholder="Ваш комментарий"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <Button onClick={() => selectedTask && completeTask(selectedTask.id)}>
              Отправить
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Диалог сообщения об ошибке */}
      <Dialog open={!!bugReportTask} onOpenChange={() => setBugReportTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Сообщить об ошибке</DialogTitle>
            <DialogDescription>
              Опишите проблему с заданием "{bugReportTask?.title}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Textarea
                placeholder="Опишите что не так с этим заданием..."
                value={bugDescription}
                onChange={(e) => setBugDescription(e.target.value)}
                rows={4}
                data-testid="textarea-bug-description"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setBugReportTask(null)}
                data-testid="button-cancel-bug-report"
              >
                Отмена
              </Button>
              <Button 
                onClick={submitBugReport}
                disabled={!bugDescription.trim()}
                data-testid="button-submit-bug-report"
              >
                Отправить
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}