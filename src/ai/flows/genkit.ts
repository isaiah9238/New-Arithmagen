'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const anomalyDetectionFlow = ai.defineFlow(
  {
    name: 'anomalyDetectionFlow',
    inputSchema: z.string(),
    outputSchema: z.object({
      integrity: z.number(),
      analysis: z.string(),
    }),
  },
  async (logData: string) => {
    const response = await ai.generate({
      model: 'googleai/gemini-2.5-flash',
      prompt: `Analyze these Alchemist Fortress logs for anomalies: ${logData}`,
    });

    return {
      integrity: 100,
      analysis: response.text,
    };
  }
);
