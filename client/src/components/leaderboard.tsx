import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { User } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Trophy } from "lucide-react";
import ProfileCard from "./ProfileCard";

export default function Leaderboard() {
  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/leaderboard"],
  });
  
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  if (isLoading) {
    return <div>Загрузка таблицы лидеров...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-500" />
          Таблица лидеров
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {users?.map((user, index) => (
            <div
              key={user.id}
              className="flex items-center gap-4 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
              onClick={() => setSelectedUser(user)}
              data-testid={`row-user-${user.id}`}
            >
              <div className="font-bold text-lg w-6">{index + 1}</div>
              <Avatar>
                <AvatarImage src={user.avatar || undefined} />
                <AvatarFallback>
                  {user.username.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-medium">{user.username}</div>
                <div className="text-sm text-muted-foreground">
                  Уровень {user.level}
                </div>
              </div>
              <div className="text-right">
                <div className="font-medium">{user.reputation}</div>
                <div className="text-sm text-muted-foreground">очков</div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>

      {/* Диалог с анимированным профилем */}
      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-md p-0 bg-transparent border-none shadow-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Профиль пользователя</DialogTitle>
            <DialogDescription>
              Анимированная карточка профиля {selectedUser?.username}
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <ProfileCard
              name={selectedUser.username}
              title={`Уровень ${selectedUser.level}`}
              handle={selectedUser.username}
              status={`${selectedUser.reputation} очков репутации`}
              contactText="Закрыть"
              avatarUrl={selectedUser.avatar || undefined}
              showUserInfo={false}
              enableTilt={true}
              enableMobileTilt={false}
              onContactClick={() => setSelectedUser(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}