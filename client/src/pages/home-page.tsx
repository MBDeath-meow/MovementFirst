import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import UserProfile from "@/components/user-profile";
import TasksList from "@/components/tasks-list";
import AchievementsDisplay from "@/components/achievements-display";
import Leaderboard from "@/components/leaderboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { Settings } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function HomePage() {
  const { logoutMutation } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b bg-background/20 dark:bg-background/20 bg-white/90 backdrop-blur-md border-white/10 dark:border-white/10 border-gray-200">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Движение Первых</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/admin/login">
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Админ панель
              </Button>
            </Link>
            <Button 
              variant="outline" 
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? "Выход..." : "Выйти"}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <UserProfile />

            <div className="mt-8">
              <Tabs defaultValue="tasks">
                <TabsList className="w-full">
                  <TabsTrigger value="tasks">Задания</TabsTrigger>
                  <TabsTrigger value="achievements">Достижения</TabsTrigger>
                </TabsList>
                <TabsContent value="tasks">
                  <TasksList />
                </TabsContent>
                <TabsContent value="achievements">
                  <AchievementsDisplay />
                </TabsContent>
              </Tabs>
            </div>
          </div>

          <div>
            <Leaderboard />
          </div>
        </div>
      </main>
    </div>
  );
}