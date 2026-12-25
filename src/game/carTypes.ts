export type CarCategory = 'Street' | 'GT3' | 'Supercar' | 'Hypercar' | 'Prototype';

export type CarBodyStyle = 'coupe' | 'gt' | 'wedge' | 'hyper' | 'proto';

export interface CarRatings {
  topSpeed: number; // 0..100
  acceleration: number; // 0..100
  handling: number; // 0..100
  nitro: number; // 0..100
}

export interface CarSpecs {
  topSpeedKmh: number;
  zeroToHundredSec: number;
  powerKw: number;
  torqueNm: number;
  weightKg: number;
  engine: string;
  layout: string;
  transmission: string;
}

export interface CarVisualProfile {
  bodyStyle: CarBodyStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  caliperColor: string;
  length: number;
  width: number;
  height: number;
  wingScale: number;
  hasRoofScoop: boolean;
  hasCanards: boolean;
  twoToneHood?: boolean;
  chromeGrille?: boolean;
  lightStyle?: 'bar' | 'y-shape' | 'twin' | 'boomerang';
  exhaustStyle?: 'dual' | 'quad' | 'center' | 'side';
  lowerAccentColor?: string;
  paintFinish?: 'gloss' | 'matte' | 'chrome';
  useCustomPaint?: boolean;
}

export interface CarEntry {
  id: string;
  manufacturer: string;
  name: string;
  year: number;
  category: CarCategory;
  classCode: 'D' | 'C' | 'B' | 'A' | 'S';
  rank: number;
  imageUrl: string;
  description: string;
  ratings: CarRatings;
  specs: CarSpecs;
  visual: CarVisualProfile;
}
