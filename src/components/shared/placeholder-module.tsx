import { ModuleIcon } from "@/components/shell/module-icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock } from "lucide-react";

interface PlaceholderModuleProps {
  id: number;
  name: string;
  icon: string;
  desc: string;
}

export function PlaceholderModule({ id, name, icon, desc }: PlaceholderModuleProps) {
  return (
    <div className="max-w-lg mx-auto py-16 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-muted">
        <ModuleIcon icon={icon} size={28} className="text-muted-foreground" />
      </div>
      <div>
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-xs font-mono text-muted-foreground">
            {String(id).padStart(2, "0")}
          </span>
          <h2 className="text-xl font-semibold">{name}</h2>
        </div>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <Card className="text-left">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock size={16} className="text-primary" />
            即将上线
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            该模块正在开发中。请先从「角色拆解器」开始积累你的个人知识库，
            后续模块将基于你积累的数据提供更强大的功能。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
