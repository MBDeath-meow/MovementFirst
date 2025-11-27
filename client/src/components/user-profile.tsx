import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Eye } from "lucide-react";
import ProfileCard from "./ProfileCard";

export default function UserProfile() {
  const { user } = useAuth();
  const [showProfileCard, setShowProfileCard] = useState(false);

  if (!user) return null;

  const progress = (user.reputation % 100) / 100;
  const pointsToNextLevel = 100 - (user.reputation % 100);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Ваш профиль</CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowProfileCard(true)}
            className="gap-2"
            data-testid="button-view-profile-card"
          >
            <Eye className="h-4 w-4" />
            Посмотреть карточку
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.avatar || undefined} />
            <AvatarFallback>{user.username.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <h3 className="text-2xl font-bold mb-1">{user.username}</h3>
            <div className="text-muted-foreground mb-4">
              Уровень {user.level} • {user.reputation} очков всего
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Прогресс до Уровня {user.level + 1}</span>
                <span>Нужно еще {pointsToNextLevel} очков</span>
              </div>
              <Progress value={progress * 100} />
            </div>
          </div>
        </div>
      </CardContent>

      {/* Диалог с анимированной карточкой профиля */}
      <Dialog open={showProfileCard} onOpenChange={setShowProfileCard}>
        <DialogContent className="max-w-md p-0 bg-transparent border-none shadow-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Анимированная карточка профиля</DialogTitle>
            <DialogDescription>
              Красивая анимированная карточка профиля {user.username}
            </DialogDescription>
          </DialogHeader>
          <ProfileCard
            name={user.username}
            title={`Уровень ${user.level}`}
            handle={user.username}
            status={`${user.reputation} очков репутации`}
            contactText="Закрыть"
            avatarUrl={user.avatar || undefined}
            showUserInfo={false}
            enableTilt={true}
            enableMobileTilt={false}
            onContactClick={() => setShowProfileCard(false)}
          />
        </DialogContent>
      </Dialog>
    </Card>
  );
}