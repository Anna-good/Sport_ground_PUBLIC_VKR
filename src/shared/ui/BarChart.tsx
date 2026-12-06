import styles from './barChart.module.scss';
import { BarChartContainer } from './BarChartContainer';

interface BarChartProps {
  values: number[];
  labels: string[];
  ariaLabel: string;
}

/** Столбчатая диаграмма; последний столбец подсвечен акцентным цветом. */
export function BarChart({ values, labels, ariaLabel }: BarChartProps) {
  const max = Math.max(...values, 1);
  return (
    <BarChartContainer role="img" aria-label={ariaLabel}>
      {values.map((v, i) => (
        <div key={i}>
          <i className={i === values.length - 1 ? styles.a : ''} style={{ height: `${Math.round((v / max) * 100)}%`, animationDelay: `${i * 0.08}s` }} />
          <span>{labels[i]}</span>
        </div>
      ))}
    </BarChartContainer>
  );
}
