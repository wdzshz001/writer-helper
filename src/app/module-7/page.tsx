import { MODULES } from '@/lib/modules';
import { PlaceholderModule } from '@/components/shared/placeholder-module';

const mod = MODULES[6];
export default function Page() {
  return <PlaceholderModule id={mod.id} name={mod.name} icon={mod.icon} desc={mod.desc} />;
}
