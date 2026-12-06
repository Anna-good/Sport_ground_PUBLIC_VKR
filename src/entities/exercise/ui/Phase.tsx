import { illustrations } from '../model/illustrations';
import styles from './exercise.module.scss';

export function Phase({ scene, phase }: { scene: (typeof illustrations)[string]; phase: 0 | 1 }) {
  const [head, torso, arms, legs, farLimbs] = scene.poses[phase];
  const [cx, cy] = head.split(' ');
  const line = (points: string) => `M${points}`;

  return (
    <svg className={styles["exercisePhase"]} viewBox="0 0 240 180" aria-hidden="true">
      <circle cx="120" cy="92" r="63" fill="#e0efe7" />
      <path d="M24 157H216" stroke="#b6d3c5" strokeWidth="2" />
      <g fill="none" stroke="#3b806b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        {scene.equipment && <path d={scene.equipment} />}
        {scene.movingEquipment && <path d={scene.movingEquipment[phase]} stroke="#539f84" />}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {farLimbs && <path d={line(farLimbs)} stroke="#637d76" strokeWidth="6" />}
        <path d={line(torso)} stroke="#183c36" strokeWidth="11" />
        <path d={line(arms)} stroke="#183c36" strokeWidth="5" />
        <path d={line(legs)} stroke="#183c36" strokeWidth="7" />
      </g>
      <circle cx={cx} cy={cy} r="10" fill="#183c36" />
      <circle cx={cx} cy={cy} r="4" fill="#89c4aa" />
    </svg>
  );
}
