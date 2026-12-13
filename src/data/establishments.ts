import { Establishment } from '../types/orientation';
import rawData from './orientationDatabase.json';

export const INITIAL_ESTABLISHMENTS: Establishment[] =
  rawData as unknown as Establishment[];
