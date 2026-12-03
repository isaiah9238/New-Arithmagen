import { ai } from './instance';
import { db } from '@/lib/firebase-admin';

export { ai };
export const adminDb = db;

export {
  calculateDerivative,
  calculateIntegral,
  factorPolynomial,
  adjustTraverseLeastSquares,
  suggestToleranceStandard,
  runCircleFit,
} from './flows/cogo-and-math-flows';
