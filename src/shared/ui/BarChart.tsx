import styles from './barChart.module.scss';
import { BarChartContainer } from './BarChartContainer';

interface BarChartProps {
  values: number[];
  labels: string[];
  ariaLabel: string;
  maxValue?: number;
  valueLabels?: string[];
  showEmptyMarker?: boolean;
}

/** Столбчатая диаграмма; последний столбец подсвечен акцентным цветом. */
export function BarChart({ values, labels, ariaLabel, maxValue, valueLabels, showEmptyMarker }: BarChartProps) {
  const max = Math.max(maxValue ?? Math.max(...values), 1);
  const descriptions = values.map((value, index) => `${labels[index]} — ${valueLabels?.[index] ?? value}`);

  return (
    <BarChartContainer role="img" aria-label={`${ariaLabel}. ${descriptions.join('; ')}`}>
      {values.map((value, i) => (
        <div className={styles.column} key={i} title={descriptions[i]}>
          <div className={styles.track}>
            {value > 0 ? (
              <i className={i === values.length - 1 ? styles.a : ''}
                style={{ height: `${Math.min(value / max, 1) * 100}%` }} />
            ) : showEmptyMarker && <i className={styles.emptyMarker} />}
          </div>
          <span>{labels[i]}</span>
        </div>
      ))}
    </BarChartContainer>
  );
}
