import { Inline } from '@/shared/ui';
import type { Equipment } from '../model/venue';

/** Теги оборудования площадки: «Турник ×2». */
export function EquipmentTags({ equipment, limit }: { equipment: Equipment[]; limit?: number }) {
  return (
    <Inline className="wrap g8">
      {equipment.slice(0, limit).map((e) => (
        <span key={e.name} className="tag">
          {e.name}
          {e.count > 1 ? ` ×${e.count}` : ''}
        </span>
      ))}
    </Inline>
  );
}
