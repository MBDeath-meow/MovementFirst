import { useQuery } from "@tanstack/react-query";
import { Achievement, Task } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Medal } from "lucide-react";

export default function AchievementsDisplay() {
  const { data: achievements, isLoading: loadingAchievements } = useQuery<Achievement[]>({
    queryKey: ["/api/achievements"],
  });

  const { data: tasks, isLoading: loadingTasks } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  if (loadingAchievements || loadingTasks) {
    return <div>Загрузка достижений...</div>;
  }

  return (
    <div className="space-y-4">
      {achievements?.map((achievement) => {
        const task = tasks?.find((t) => t.id === achievement.taskId);
        if (!task) return null;

        return (
          <Card key={achievement.id}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Medal className="h-6 w-6 text-yellow-500" />
                <CardTitle className="text-lg">{task.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                Получено {new Date(achievement.completedAt).toLocaleDateString('ru-RU')}
              </div>
              <div className="mt-2 text-sm">
                Заработано {task.reputationReward} очков репутации
              </div>
            </CardContent>
          </Card>
        );
      })}

      {achievements?.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Пока нет достижений. Выполняйте задания, чтобы получать достижения!
          </CardContent>
        </Card>
      )}
    </div>
  );
}