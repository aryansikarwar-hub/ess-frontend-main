import type { ISODateString } from './common';

export const MEASUREMENT_TYPES = [
  'temperature',
  'pressure',
  'voltage',
  'current',
  'vibration',
  'humidity',
  'stress',
  'cycleCount',
] as const;
export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

export interface MeasurementDescriptor {
  key: MeasurementType;
  label: string;
  unit: string;
  /** Engineering acceptance window used to flag out-of-spec readings. */
  nominalMin: number;
  nominalMax: number;
  /** Decimal places used when the value is rendered. */
  precision: number;
}

/**
 * Channel catalogue. Charts, validation and anomaly explanations all read the
 * unit and spec window from here rather than restating them.
 */
export const MEASUREMENT_CATALOG: Record<MeasurementType, MeasurementDescriptor> = {
  temperature: { key: 'temperature', label: 'Temperature', unit: '°C', nominalMin: -55, nominalMax: 125, precision: 1 },
  pressure: { key: 'pressure', label: 'Pressure', unit: 'kPa', nominalMin: 80, nominalMax: 120, precision: 1 },
  voltage: { key: 'voltage', label: 'Voltage', unit: 'V', nominalMin: 3.1, nominalMax: 3.5, precision: 3 },
  current: { key: 'current', label: 'Current', unit: 'mA', nominalMin: 110, nominalMax: 190, precision: 1 },
  vibration: { key: 'vibration', label: 'Vibration', unit: 'g RMS', nominalMin: 0, nominalMax: 6.5, precision: 2 },
  humidity: { key: 'humidity', label: 'Humidity', unit: '% RH', nominalMin: 20, nominalMax: 85, precision: 1 },
  stress: { key: 'stress', label: 'Thermal Stress', unit: 'MPa', nominalMin: 0, nominalMax: 240, precision: 1 },
  cycleCount: { key: 'cycleCount', label: 'Cycle Count', unit: 'cycles', nominalMin: 0, nominalMax: 1000, precision: 0 },
};

export const MEASUREMENT_TYPE_LIST: MeasurementDescriptor[] = MEASUREMENT_TYPES.map(
  (key) => MEASUREMENT_CATALOG[key],
);

export interface Measurement {
  id: string;
  componentId: string;
  lotId: string;
  type: MeasurementType;
  value: number;
  unit: string;
  recordedAt: ISODateString;
  /** ESS profile stage the reading was captured in. */
  cycle: number;
  /** Thermal/vibration chamber identifier. */
  chamberId: string;
  inSpec: boolean;
  /** Standard deviations from the rolling baseline for this channel. */
  deviationSigma: number;
}

/** A single point on a measurement time series, shaped for the chart layer. */
export interface MeasurementSeriesPoint {
  timestamp: ISODateString;
  cycle: number;
  value: number;
  upperSpec: number;
  lowerSpec: number;
  baseline: number;
}

export interface MeasurementSeries {
  componentId: string;
  type: MeasurementType;
  unit: string;
  points: MeasurementSeriesPoint[];
  stats: {
    min: number;
    max: number;
    mean: number;
    stdDev: number;
    /** Process capability index — the number reliability engineers ask for. */
    cpk: number;
    outOfSpecCount: number;
  };
}
