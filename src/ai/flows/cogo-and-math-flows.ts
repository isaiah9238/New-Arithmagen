'use server';

import { ai } from '../instance';
import {
  CalculateDerivativeInputSchema,
  CalculateDerivativeOutputSchema,
} from '../schemas/calculate-derivative-schema';
import {
  CalculateIntegralInputSchema,
  CalculateIntegralOutputSchema,
} from '../schemas/calculate-integral-schema';
import {
  FactorPolynomialInputSchema,
  FactorPolynomialOutputSchema,
} from '../schemas/factor-polynomial-schema';
import {
  LeastSquaresAdjustmentInputSchema,
  LeastSquaresAdjustmentOutputSchema,
} from '../schemas/least-squares-adjustment-schema';
import {
  SuggestToleranceStandardInputSchema,
  SuggestToleranceStandardOutputSchema,
} from '../schemas/suggest-tolerance-standard-schema';
import {
  CircleFitInputSchema,
  CircleFitOutputSchema,
} from '../schemas/circle-fit-schema';

export const calculateDerivative = ai.defineFlow(
  {
    name: 'calculateDerivative',
    inputSchema: CalculateDerivativeInputSchema,
    outputSchema: CalculateDerivativeOutputSchema,
  },
  async (input) => {
    const { output } = await ai.generate({
      prompt: `Differentiate "${input.expression}" with respect to "${input.variable}". Return JSON matching the schema with derivative, simplified, and latex.`,
      output: { schema: CalculateDerivativeOutputSchema },
    });
    if (!output) throw new Error('Failed to generate derivative');
    return output;
  }
);

export const calculateIntegral = ai.defineFlow(
  {
    name: 'calculateIntegral',
    inputSchema: CalculateIntegralInputSchema,
    outputSchema: CalculateIntegralOutputSchema,
  },
  async (input) => {
    const boundsText =
      input.lowerBound !== undefined || input.upperBound !== undefined
        ? ` from ${input.lowerBound ?? ''} to ${input.upperBound ?? ''}`
        : ' (indefinite)';
    const { output } = await ai.generate({
      prompt: `Integrate "${input.expression}" with respect to "${input.variable}"${boundsText}. Return JSON matching the schema.`,
      output: { schema: CalculateIntegralOutputSchema },
    });
    if (!output) throw new Error('Failed to generate integral');
    return output;
  }
);

export const factorPolynomial = ai.defineFlow(
  {
    name: 'factorPolynomial',
    inputSchema: FactorPolynomialInputSchema,
    outputSchema: FactorPolynomialOutputSchema,
  },
  async (input) => {
    const { output } = await ai.generate({
      prompt: `Factor the polynomial "${input.expression}" and list its roots as strings. Return JSON matching the schema.`,
      output: { schema: FactorPolynomialOutputSchema },
    });
    if (!output) throw new Error('Failed to factor polynomial');
    return output;
  }
);

export const adjustTraverseLeastSquares = ai.defineFlow(
  {
    name: 'adjustTraverseLeastSquares',
    inputSchema: LeastSquaresAdjustmentInputSchema,
    outputSchema: LeastSquaresAdjustmentOutputSchema,
  },
  async (input) => {
    let curY = input.startPoint.y;
    let curX = input.startPoint.x;
    const rawPts = [{ pointNumber: 0, y: curY, x: curX }];
    let totalDist = 0;

    for (let i = 0; i < input.legs.length; i++) {
      const leg = input.legs[i];
      const rad = (leg.bearing * Math.PI) / 180;
      const dLat = leg.distance * Math.cos(rad);
      const dDep = leg.distance * Math.sin(rad);
      curY += dLat;
      curX += dDep;
      totalDist += leg.distance;
      rawPts.push({ pointNumber: i + 1, y: curY, x: curX });
    }

    const last = rawPts[rawPts.length - 1];
    const errY = last.y - input.startPoint.y;
    const errX = last.x - input.startPoint.x;
    const linearMisclosure = Math.hypot(errY, errX);
    const precision = linearMisclosure > 0 && totalDist > 0 ? `1:${Math.round(totalDist / linearMisclosure)}` : 'Exact';

    let cumDist = 0;
    const adjustedPoints = rawPts.map((pt, idx) => {
      if (idx === 0) return { pointNumber: 0, y: input.startPoint.y, x: input.startPoint.x };
      cumDist += input.legs[idx - 1].distance;
      const ratio = totalDist > 0 ? cumDist / totalDist : 0;
      return {
        pointNumber: pt.pointNumber,
        y: pt.y - errY * ratio,
        x: pt.x - errX * ratio,
      };
    });

    return {
      adjustedPoints,
      summary: `Compass-rule adjustment across ${input.legs.length} legs (total length ${totalDist.toFixed(4)}). Closure misclosure: dY=${errY.toFixed(4)}, dX=${errX.toFixed(4)}, linear=${linearMisclosure.toFixed(4)} (${precision}).`,
    };
  }
);

export const suggestToleranceStandard = ai.defineFlow(
  {
    name: 'suggestToleranceStandard',
    inputSchema: SuggestToleranceStandardInputSchema,
    outputSchema: SuggestToleranceStandardOutputSchema,
  },
  async (input) => {
    const mods = input.modifiers?.length ? `Modifiers: ${input.modifiers.join(', ')}. ` : '';
    const acc = input.accuracyRequirements ? `Accuracy req: ${input.accuracyRequirements}. ` : '';
    const { output } = await ai.generate({
      prompt: `Recommend a surveying or geometric tolerance standard for surveyType="${input.surveyType}", terrain="${input.terrain}". ${mods}${acc}Return JSON matching the schema.`,
      output: { schema: SuggestToleranceStandardOutputSchema },
    });
    if (!output) throw new Error('Failed to suggest tolerance standard');
    return output;
  }
);

export const runCircleFit = ai.defineFlow(
  {
    name: 'runCircleFit',
    inputSchema: CircleFitInputSchema,
    outputSchema: CircleFitOutputSchema,
  },
  async (input) => {
    const pts = input.points;
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const radius = radii.reduce((s, r) => s + r, 0) / radii.length;
    const residuals = radii.map((r) => r - radius);
    const rmse = Math.sqrt(residuals.reduce((s, e) => s + e * e, 0) / pts.length);
    const threshold = Math.max(rmse * 2.5, 1e-6);

    const observations = pts.map((p, i) => ({
      id: p.id ?? `P${i + 1}`,
      residual: residuals[i],
      isOutlier: Math.abs(residuals[i]) > threshold,
    }));

    return {
      center: { x: cx, y: cy },
      radius,
      rmse,
      observations,
      analysis: `Fitted circle to ${pts.length} points at (${cx.toFixed(4)}, ${cy.toFixed(4)}) with R=${radius.toFixed(4)} and RMSE=${rmse.toFixed(4)}. Flagged ${observations.filter((o) => o.isOutlier).length} potential outlier(s).`,
    };
  }
);

