import { MODULES } from '@/lib/modules';
import { PlaceholderModule } from '@/components/shared/placeholder-module';

const mod = MODULES[7];
export default function Page() {
  return <PlaceholderModule id={mod.id} name={mod.name} icon={mod.icon} desc={mod.desc} />;
}
