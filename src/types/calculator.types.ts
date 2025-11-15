/**
 * Calculator Type Definitions
 *
 * Type definitions for the Social Security calculator frontend components.
 * Supports both legacy optimal-first approach and new user-first approach.
 */

// Re-export all types from enhanced-calculator.types for consistency
export * from './enhanced-calculator.types';

// Import types we need to reference
import type {
  AssumptionData,
  YearlyProjection,
  CoupleYearlyProjection,
  StrategyEvaluation,
  CoupleStrategyEvaluation,
  SurvivorProjection,
} from './enhanced-calculator.types';

// Additional frontend-specific types

/**
 * Individual input data (user-first approach)
 */
export interface IndividualInputData {
  birthDate: string;
  pia: number;
  lifeExpectancy: number;
  inflationRate: number;
  claimingAge?: number; // User-selected claiming age
  claimingDate?: string; // User-selected claiming date (YYYY-MM format)
}

/**
 * Couple spouse input data (user-first approach)
 */
export interface SpouseInputData {
  birthDate: string;
  pia: number;
  lifeExpectancy: number;
  claimingAge?: number; // User-selected claiming age
  claimingDate?: string; // User-selected claiming date (YYYY-MM format)
}

/**
 * Couple input data (user-first approach)
 */
export interface CoupleInputData {
  spouse1: SpouseInputData;
  spouse2: SpouseInputData;
  inflationRate: number;
  spousalBenefitsDate?: string; // Optional spousal benefits claiming date
}

/**
 * Calculation input (supports both individual and couple)
 */
export interface CalculationInput {
  mode: 'individual' | 'couple';
  individual?: IndividualInputData;
  couple?: CoupleInputData;
  assumptions: AssumptionData;
}

/**
 * Calculation result (can be individual or couple)
 */
export interface CalculationResult {
  type: 'individual' | 'couple';
  individual?: IndividualResult;
  couple?: CoupleResult;
  metadata?: {
    calculatedAt: string;
    assumptions: AssumptionData;
    discountRate: number;
  };
}

/**
 * Individual calculation result
 */
export interface IndividualResult {
  optimalAge: number;
  optimalMonthlyBenefit: number;
  optimalLifetimeBenefit: number;
  fra: number;
  yearlyProjections?: YearlyProjection[];
  allStrategies?: StrategyEvaluation[];
  alternativeStrategies: StrategyEvaluation[];
  comparisonWithAge62?: {
    age62MonthlyBenefit: number;
    age62LifetimeBenefit: number;
    age62PresentValue?: number;
    additionalLifetimeBenefit: number;
    additionalPresentValue?: number;
    percentageIncrease: number;
  };
  strategies?: StrategyEvaluation[]; // Legacy compatibility
  optimalPresentValue?: number; // Enhanced feature
  userStrategy?: StrategyEvaluation; // User-selected strategy (new)
}

/**
 * Couple calculation result
 */
export interface CoupleResult {
  optimalStrategy: CoupleStrategyEvaluation;
  spouse1Fra: number;
  spouse2Fra: number;
  higherEarnerSpouse?: 1 | 2;
  yearlyProjections?: CoupleYearlyProjection[];
  survivorScenarios?: {
    spouse1Outlives: SurvivorProjection;
    spouse2Outlives: SurvivorProjection;
  };
  allStrategies?: CoupleStrategyEvaluation[];
  alternativeStrategies: CoupleStrategyEvaluation[];
  optimalPresentValue?: number; // Enhanced feature
  userStrategy?: CoupleStrategyEvaluation; // User-selected strategy (new)
}
