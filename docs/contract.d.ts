/** Scenario module signature for src/workflow.mjs. The project opens without a compiler. */
export type Channel = 'chat' | 'email' | 'voice';
export type Remedy = 'store_credit' | 'card_refund' | 'replacement';
export interface Scenario {
  version: 1;
  id: string;
  title: string;
  claims: { id:string; valueInr:number }[];
  agents: { id:string; channel:Channel; claimId:string; action:Remedy }[];
}
export interface Outcome {
  issuedInr: number;
  counts: Record<string, number>; // Number of resolutions for each claim ID
  violates: boolean;
}
export interface Run {
  order: string[]; // agent IDs, each occurring twice in event order
  before: Outcome;
  after: Outcome;
}
export declare function parseScenario(raw: string): Scenario;
export declare function analyzeScenario(input: Scenario): Run[];
