import { illustrations } from '../model/illustrations';
import type { Exercise } from '../model/exercise';
import styles from './exercise.module.scss';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { Phase } from './Phase';
import { texts } from '../texts';

export function ExerciseIllustration({ exercise, thumbnail = false }: { exercise: Exercise; thumbnail?: boolean }) {
  const scene = illustrations[exercise.id];
  if (!scene) return null;

  if (thumbnail) {
    return <ExerciseThumbnail><Phase scene={scene} phase={1} /></ExerciseThumbnail>;
  }

  return (
    <figure className={styles["exerciseIllustration"]} aria-label={texts.skhemaUprazhneniya(exercise.name)}>
      <div>
        <Phase scene={scene} phase={0} />
        <span className="small">{texts.iskhodnoePolozhenie}</span>
      </div>
      <div>
        <Phase scene={scene} phase={1} />
        <span className="small">{scene.hold ? texts.uderzhanie : texts.fazaDvizheniya}</span>
      </div>
    </figure>
  );
}
